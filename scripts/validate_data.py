#!/usr/bin/env python3
"""
Academic Website Data Validator (Astro + src/data/)

Validates:
1. src/data/publications.bib:
   - Balanced braces & BibTeX syntax
   - Duplicate citation keys (raw pre-scan)
   - Normalized duplicate paper titles
   - Required fields (title, author, year, journal/booktitle) & valid year range
   - Strict allowlist for standard + AGENTS.md custom fields
   - Missing or malformed DOI
   - Uncleaned TODO / FIXME / TBD markers
   - Existence of local /assets/... files referenced in thumb/pdf fields
2. src/data/*.yaml:
   - Valid YAML syntax & non-empty structure
   - Required fields per file schema (news, patents, grants, research, site, people, service)
   - Duplicate patent numbers & news date/category format checks
   - Uncleaned TODO / FIXME / TBD markers
3. src/data/join*.md:
   - Uncleaned TODO / FIXME / TBD markers

Usage:
  python scripts/validate_data.py
  python scripts/validate_data.py --strict
  python scripts/validate_data.py --require-doi --strict-todo
"""

from __future__ import annotations

import argparse
import re
import sys
import unicodedata
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any

try:
    import yaml
except ImportError:
    print("[ERROR] Missing dependency 'PyYAML'. Run: pip install -r scripts/requirements.txt")
    sys.exit(2)

try:
    import bibtexparser
    from bibtexparser.bparser import BibTexParser
except ImportError:
    print("[ERROR] Missing dependency 'bibtexparser'. Run: pip install -r scripts/requirements.txt")
    sys.exit(2)


# ---------------------------------------------------------------------------
# Configuration & Schema Rules (Aligned with AGENTS.md)
# ---------------------------------------------------------------------------

MIN_VALID_YEAR = 1980
MAX_VALID_YEAR = 2035

STANDARD_BIBTEX_FIELDS = {
    "title",
    "author",
    "editor",
    "journal",
    "booktitle",
    "year",
    "month",
    "volume",
    "number",
    "pages",
    "publisher",
    "address",
    "organization",
    "series",
    "edition",
    "chapter",
    "school",
    "institution",
    "howpublished",
    "doi",
    "url",
    "issn",
    "isbn",
    "eprint",
    "archiveprefix",
    "primaryclass",
    "abstract",
    "keywords",
    "annote",
    "crossref",
    "type",
}

# Custom fields explicitly authorized in AGENTS.md
CUSTOM_BIBTEX_FIELDS = {
    "selected",
    "topic",
    "venue_short",
    "pdf",
    "code",
    "project",
    "thumb",
    "note",
}

ALLOWED_BIBTEX_FIELDS = STANDARD_BIBTEX_FIELDS | CUSTOM_BIBTEX_FIELDS

ALLOWED_NEWS_CATEGORIES = {"Paper", "Award", "Grant", "Talk", "Lab", "Service"}

# Required list-item keys for tabular YAML files
LIST_YAML_REQUIRED_KEYS: dict[str, set[str]] = {
    "news.yaml": {"date", "category", "text"},
    "patents.yaml": {"title", "country", "number", "year", "status"},
    "grants.yaml": {"title", "agency", "role", "period"},
}

REQUIRED_DATA_FILES = [
    "site.yaml",
    "publications.bib",
]

TODO_PATTERN = re.compile(r"\b(TODO|FIXME|TBD)\b", re.IGNORECASE)
BIB_ENTRY_HEADER_PATTERN = re.compile(r"^\s*@([a-zA-Z]+)\s*\{\s*([^,\s]+)\s*,")
DOI_PATTERN = re.compile(r"^10\.\d{4,9}/\S+$")
DATE_PATTERN = re.compile(r"^\d{4}(-\d{2})?(-\d{2})?$")


# ---------------------------------------------------------------------------
# Issue Tracking
# ---------------------------------------------------------------------------

@dataclass
class Issue:
    level: str  # "ERROR" | "WARN"
    file: str
    message: str
    line: int | None = None

    def format(self) -> str:
        loc = f"{self.file}:{self.line}" if self.line is not None else self.file
        return f"[{self.level}] {loc} - {self.message}"


class Validator:
    def __init__(
        self,
        project_root: Path,
        data_dir: Path,
        strict_todo: bool = False,
        require_doi: bool = False,
        check_assets: bool = True,
    ) -> None:
        self.project_root = project_root
        self.data_dir = data_dir
        self.public_dir = project_root / "public"
        self.strict_todo = strict_todo
        self.require_doi = require_doi
        self.check_assets = check_assets
        self.issues: list[Issue] = []
        self.known_research_topics: set[str] = set()

    def error(self, file: Path | str, message: str, line: int | None = None) -> None:
        self.issues.append(Issue("ERROR", self._rel(file), message, line))

    def warn(self, file: Path | str, message: str, line: int | None = None) -> None:
        self.issues.append(Issue("WARN", self._rel(file), message, line))

    def _rel(self, file: Path | str) -> str:
        path = Path(file)
        try:
            return str(path.relative_to(self.project_root)).replace("\\", "/")
        except ValueError:
            return str(path).replace("\\", "/")

    # -----------------------------------------------------------------------
    # Helpers
    # -----------------------------------------------------------------------

    def scan_todos(self, file_path: Path, raw_text: str) -> None:
        for idx, line in enumerate(raw_text.splitlines(), start=1):
            if TODO_PATTERN.search(line):
                msg = f"Uncleaned TODO/FIXME marker: {line.strip()[:90]}"
                if self.strict_todo:
                    self.error(file_path, msg, line=idx)
                else:
                    self.warn(file_path, msg, line=idx)

    @staticmethod
    def normalize_title(title: str) -> str:
        # Remove LaTeX braces and common formatting macros, keep alphanumerics & CJK
        cleaned = re.sub(r"\\[a-zA-Z]+\{([^}]*)\}", r"\1", title)
        cleaned = cleaned.replace("{", "").replace("}", "")
        cleaned = unicodedata.normalize("NFKC", cleaned).lower()
        cleaned = re.sub(r"[^a-z0-9\u4e00-\u9fff]+", " ", cleaned)
        return " ".join(cleaned.split())

    def check_local_asset(self, source_file: Path, field_name: str, value: str, context: str) -> None:
        if not self.check_assets or not self.public_dir.exists():
            return
        val = value.strip()
        if not val or val.startswith(("http://", "https://", "mailto:", "#")):
            return
        if val.startswith("/"):
            asset_path = self.public_dir / val.lstrip("/")
            if not asset_path.exists():
                self.warn(
                    source_file,
                    f"{context}: '{field_name}' points to missing local asset '{val}' (expected at public/{val.lstrip('/')})",
                )

    # -----------------------------------------------------------------------
    # YAML Validation
    # -----------------------------------------------------------------------

    def validate_yaml_files(self) -> None:
        yaml_files = sorted(
            list(self.data_dir.glob("*.yaml")) + list(self.data_dir.glob("*.yml"))
        )

        for file_path in yaml_files:
            try:
                raw_text = file_path.read_text(encoding="utf-8")
            except OSError as exc:
                self.error(file_path, f"Cannot read file: {exc}")
                continue

            self.scan_todos(file_path, raw_text)

            try:
                data = yaml.safe_load(raw_text)
            except yaml.YAMLError as exc:
                line = getattr(getattr(exc, "problem_mark", None), "line", None)
                line_num = line + 1 if isinstance(line, int) else None
                self.error(file_path, f"Invalid YAML syntax: {exc}", line=line_num)
                continue

            if data is None:
                self.error(file_path, "YAML file is empty.")
                continue

            name = file_path.name
            if name in LIST_YAML_REQUIRED_KEYS:
                self._validate_list_yaml(file_path, data, LIST_YAML_REQUIRED_KEYS[name])
            elif name == "research.yaml":
                self._validate_research_yaml(file_path, data)
            elif name == "site.yaml":
                self._validate_site_yaml(file_path, data)
            elif name == "people.yaml":
                self._validate_people_yaml(file_path, data)
            elif name == "service.yaml":
                if not isinstance(data, dict) or not data:
                    self.error(file_path, "service.yaml must be a non-empty YAML mapping.")

    def _validate_list_yaml(self, file_path: Path, data: Any, required_keys: set[str]) -> None:
        # Support either top-level list or single-key wrapper (e.g., items: [...])
        records = data
        if isinstance(data, dict) and len(data) == 1:
            sole_val = next(iter(data.values()))
            if isinstance(sole_val, list):
                records = sole_val

        if not isinstance(records, list):
            self.error(file_path, "Expected a YAML list of entries.")
            return

        seen_patent_numbers: dict[str, int] = {}

        for idx, item in enumerate(records, start=1):
            if not isinstance(item, dict):
                self.error(file_path, f"Entry #{idx} must be a YAML mapping.")
                continue

            missing = [k for k in sorted(required_keys) if k not in item or item[k] in (None, "")]
            if missing:
                self.error(file_path, f"Entry #{idx} missing required field(s): {', '.join(missing)}")

            # File-specific semantic checks
            if file_path.name == "news.yaml":
                date_val = str(item.get("date", "")).strip()
                if date_val and not DATE_PATTERN.match(date_val):
                    self.error(file_path, f"Entry #{idx} invalid date format '{date_val}' (use YYYY-MM-DD or YYYY-MM).")
                cat = str(item.get("category", "")).strip()
                if cat and cat not in ALLOWED_NEWS_CATEGORIES:
                    self.warn(
                        file_path,
                        f"Entry #{idx} unexpected news category '{cat}' (expected one of {sorted(ALLOWED_NEWS_CATEGORIES)}).",
                    )

            elif file_path.name == "patents.yaml":
                pnum = str(item.get("number", "")).strip()
                if pnum:
                    norm_num = re.sub(r"\s+", "", pnum).upper()
                    if norm_num in seen_patent_numbers:
                        self.error(
                            file_path,
                            f"Entry #{idx} duplicate patent number '{pnum}' (already used in entry #{seen_patent_numbers[norm_num]}).",
                        )
                    else:
                        seen_patent_numbers[norm_num] = idx
                self._validate_year_value(file_path, item.get("year"), f"Entry #{idx}")

            elif file_path.name == "grants.yaml":
                if not item.get("grant_id"):
                    self.warn(file_path, f"Entry #{idx} ('{str(item.get('title', ''))[:40]}') has no 'grant_id'.")

    def _validate_research_yaml(self, file_path: Path, data: Any) -> None:
        pillars = data
        if isinstance(data, dict):
            pillars = data.get("pillars") or data.get("areas") or next(
                (v for v in data.values() if isinstance(v, list)), None
            )
        if not isinstance(pillars, list) or not pillars:
            self.error(file_path, "research.yaml must contain a non-empty list of research pillars.")
            return

        for idx, pillar in enumerate(pillars, start=1):
            if not isinstance(pillar, dict):
                self.error(file_path, f"Research pillar #{idx} must be a YAML mapping.")
                continue
            for key in ("title", "summary"):
                if not pillar.get(key):
                    self.error(file_path, f"Research pillar #{idx} missing required field '{key}'.")
            # Collect topic identifiers for cross-checking publications.bib
            for topic_key in ("tag", "topic", "id", "slug"):
                val = pillar.get(topic_key)
                if isinstance(val, str) and val.strip():
                    self.known_research_topics.add(val.strip().lower())
            tags = pillar.get("tags") or pillar.get("topics")
            if isinstance(tags, list):
                for t in tags:
                    if isinstance(t, str) and t.strip():
                        self.known_research_topics.add(t.strip().lower())
            if isinstance(pillar.get("thumb"), str):
                self.check_local_asset(file_path, "thumb", pillar["thumb"], f"Research pillar #{idx}")

    def _validate_site_yaml(self, file_path: Path, data: Any) -> None:
        if not isinstance(data, dict) or not data:
            self.error(file_path, "site.yaml must be a non-empty YAML mapping.")
            return
        if not any(k in data for k in ("lab_name", "title", "site_title", "pi", "name")):
            self.warn(file_path, "site.yaml appears to lack core identity fields (e.g., lab_name/title/pi).")

    def _validate_people_yaml(self, file_path: Path, data: Any) -> None:
        if not isinstance(data, dict) or not data:
            self.error(file_path, "people.yaml must be a non-empty YAML mapping.")
            return
        if "pi" not in data:
            self.warn(file_path, "people.yaml is missing top-level 'pi' section.")

    def _validate_year_value(self, file_path: Path, raw_year: Any, context: str) -> None:
        year_str = str(raw_year or "").strip()
        if not re.fullmatch(r"\d{4}", year_str):
            self.error(file_path, f"{context}: invalid year '{year_str}' (expected 4-digit year).")
            return
        year_int = int(year_str)
        if not (MIN_VALID_YEAR <= year_int <= MAX_VALID_YEAR):
            self.error(file_path, f"{context}: year {year_int} out of valid range ({MIN_VALID_YEAR}-{MAX_VALID_YEAR}).")

    # -----------------------------------------------------------------------
    # BibTeX Validation
    # -----------------------------------------------------------------------

    def validate_bibtex(self) -> None:
        bib_path = self.data_dir / "publications.bib"
        if not bib_path.exists():
            return  # Handled by required files check

        try:
            raw_text = bib_path.read_text(encoding="utf-8")
        except OSError as exc:
            self.error(bib_path, f"Cannot read file: {exc}")
            return

        self.scan_todos(bib_path, raw_text)
        self._check_bib_raw_structure(bib_path, raw_text)

        parser = BibTexParser(common_strings=True)
        parser.ignore_nonstandard_types = False
        parser.homogenize_fields = False

        try:
            bib_db = bibtexparser.loads(raw_text, parser=parser)
        except Exception as exc:
            self.error(bib_path, f"BibTeX parse error: {exc}")
            return

        if not bib_db.entries:
            self.warn(bib_path, "publications.bib contains 0 BibTeX entries.")
            return

        title_to_keys: dict[str, list[str]] = defaultdict(list)
        scoped_title_to_keys: dict[tuple[str, str, str], list[str]] = defaultdict(list)

        for entry in bib_db.entries:
            cite_key = entry.get("ID", "<unknown>")
            entry_type = entry.get("ENTRYTYPE", "").lower()
            ctx = f"@{entry_type}{{{cite_key}}}"

            # 1. Check for unknown / non-allowed fields
            for field_name in entry.keys():
                if field_name in ("ID", "ENTRYTYPE"):
                    continue
                if field_name.lower() not in ALLOWED_BIBTEX_FIELDS:
                    self.error(
                        bib_path,
                        f"{ctx}: invalid/disallowed BibTeX field '{field_name}'. "
                        f"Allowed custom fields: {sorted(CUSTOM_BIBTEX_FIELDS)}",
                    )

            # Case-insensitive field lookup map
            fields = {k.lower(): str(v).strip() for k, v in entry.items() if k not in ("ID", "ENTRYTYPE")}

            # 2. Required fields
            for req in ("title", "author", "year"):
                if not fields.get(req):
                    self.error(bib_path, f"{ctx}: missing required field '{req}'.")

            if entry_type == "article" and not fields.get("journal"):
                self.error(bib_path, f"{ctx}: @article entry missing required field 'journal'.")
            elif entry_type == "inproceedings" and not fields.get("booktitle"):
                self.error(bib_path, f"{ctx}: @inproceedings entry missing required field 'booktitle'.")

            # 3. Year validation
            if fields.get("year"):
                self._validate_year_value(bib_path, fields["year"], ctx)

            # 4. Duplicate title tracking
            if fields.get("title"):
                norm_title = self.normalize_title(fields["title"])
                if norm_title:
                    title_to_keys[norm_title].append(cite_key)
                    scoped_title_to_keys[(norm_title, entry_type, fields.get("year", ""))].append(cite_key)

            # 5. DOI validation
            doi = fields.get("doi", "")
            if not doi:
                msg = f"{ctx}: missing 'doi' field."
                if self.require_doi:
                    self.error(bib_path, msg)
                else:
                    self.warn(bib_path, msg)
            else:
                if doi.lower().startswith(("http://", "https://")):
                    self.warn(
                        bib_path,
                        f"{ctx}: 'doi' should be a pure identifier (e.g., 10.1109/...), not a full URL ('{doi}').",
                    )
                elif not DOI_PATTERN.match(doi):
                    self.error(bib_path, f"{ctx}: malformed DOI '{doi}' (expected format '10.xxxx/...').")

            # 6. Custom field format checks
            if "selected" in fields and fields["selected"].lower() not in {"true", "false"}:
                self.error(bib_path, f"{ctx}: 'selected' must be 'true' or 'false', got '{fields['selected']}'.")

            if "topic" in fields and self.known_research_topics:
                entry_topics = [t.strip().lower() for t in re.split(r"[,;]", fields["topic"]) if t.strip()]
                unknown_topics = [t for t in entry_topics if t not in self.known_research_topics]
                if unknown_topics:
                    self.warn(
                        bib_path,
                        f"{ctx}: topic tag(s) {unknown_topics} not found in research.yaml ({sorted(self.known_research_topics)}).",
                    )

            for asset_field in ("thumb", "pdf"):
                if asset_field in fields:
                    self.check_local_asset(bib_path, asset_field, fields[asset_field], ctx)

        # Report duplicate titles: same (title, entry_type, year) is ERROR; cross-type/cross-year is WARN
        error_titles: set[str] = set()
        for (norm_title, entry_type, year), keys in scoped_title_to_keys.items():
            if len(keys) > 1:
                error_titles.add(norm_title)
                self.error(
                    bib_path,
                    f"Duplicate publication title detected within @{entry_type} ({year}) across keys {keys}: '{norm_title[:80]}'",
                )
        for norm_title, keys in title_to_keys.items():
            if len(keys) > 1 and norm_title not in error_titles:
                self.warn(
                    bib_path,
                    f"Identical publication title across different venue types/years {keys}: '{norm_title[:80]}'",
                )

    def _check_bib_raw_structure(self, bib_path: Path, raw_text: str) -> None:
        seen_keys: dict[str, int] = {}
        brace_depth = 0

        for idx, line in enumerate(raw_text.splitlines(), start=1):
            stripped = line.lstrip()
            if stripped.startswith("%"):
                continue

            # Detect duplicate citation keys before bibtexparser merges them
            match = BIB_ENTRY_HEADER_PATTERN.match(line)
            if match:
                entry_type = match.group(1).lower()
                cite_key = match.group(2)
                if entry_type not in {"comment", "preamble", "string"}:
                    key_lower = cite_key.lower()
                    if key_lower in seen_keys:
                        self.error(
                            bib_path,
                            f"Duplicate BibTeX citation key '{cite_key}' (first defined at line {seen_keys[key_lower]}).",
                            line=idx,
                        )
                    else:
                        seen_keys[key_lower] = idx

            # Track brace balance while ignoring escaped \{ and \}
            i = 0
            while i < len(line):
                ch = line[i]
                if ch == "\\" and i + 1 < len(line):
                    i += 2
                    continue
                if ch == "{":
                    brace_depth += 1
                elif ch == "}":
                    brace_depth -= 1
                    if brace_depth < 0:
                        self.error(bib_path, "Unmatched closing brace '}'.", line=idx)
                        brace_depth = 0
                i += 1

        if brace_depth != 0:
            self.error(bib_path, f"Unbalanced braces in publications.bib (unclosed depth: {brace_depth}).")

    # -----------------------------------------------------------------------
    # Markdown Validation (join.md / join.zh-TW.md)
    # -----------------------------------------------------------------------

    def validate_markdown_files(self) -> None:
        for md_path in sorted(self.data_dir.glob("*.md")):
            try:
                raw_text = md_path.read_text(encoding="utf-8")
            except OSError as exc:
                self.error(md_path, f"Cannot read file: {exc}")
                continue
            self.scan_todos(md_path, raw_text)

    # -----------------------------------------------------------------------
    # Runner
    # -----------------------------------------------------------------------

    def run(self) -> int:
        if not self.data_dir.exists():
            self.error(self.data_dir, f"Data directory does not exist: {self.data_dir}")
            return 1

        for req_name in REQUIRED_DATA_FILES:
            req_path = self.data_dir / req_name
            if not req_path.exists():
                self.error(req_path, f"Required data file is missing: {req_name}")

        # Validate YAML first so research.yaml topics are available for BibTeX cross-checks
        self.validate_yaml_files()
        self.validate_bibtex()
        self.validate_markdown_files()

        errors = [i for i in self.issues if i.level == "ERROR"]
        warnings = [i for i in self.issues if i.level == "WARN"]

        for issue in errors + warnings:
            print(issue.format())

        print("-" * 60)
        print(
            f"Validation summary: {len(errors)} error(s), {len(warnings)} warning(s) "
            f"(strict_todo={self.strict_todo}, require_doi={self.require_doi})"
        )

        if errors:
            print("[FAIL] Data validation failed. Fix all [ERROR] items before building.")
            return 1

        print("[OK] Data validation passed.")
        return 0


def main() -> int:
    # Prevent UnicodeEncodeError on Windows cp950 consoles
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="Validate src/data/ for Astro academic website.")
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=None,
        help="Path to data directory (default: <project_root>/src/data)",
    )
    parser.add_argument(
        "--strict-todo",
        action="store_true",
        help="Treat uncleaned TODO/FIXME/TBD markers as ERRORs.",
    )
    parser.add_argument(
        "--require-doi",
        action="store_true",
        help="Treat missing DOI fields in publications.bib as ERRORs.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Enable strict CI mode (equivalent to --strict-todo; keeps optional DOI as warning unless --require-doi is also set).",
    )
    parser.add_argument(
        "--no-asset-check",
        action="store_true",
        help="Skip verifying local /assets/... file existence under public/.",
    )
    args = parser.parse_args()

    project_root = Path(__file__).resolve().parent.parent
    data_dir = args.data_dir.resolve() if args.data_dir else (project_root / "src" / "data")

    validator = Validator(
        project_root=project_root,
        data_dir=data_dir,
        strict_todo=args.strict_todo or args.strict,
        require_doi=args.require_doi,
        check_assets=not args.no_asset_check,
    )
    return validator.run()


if __name__ == "__main__":
    sys.exit(main())
