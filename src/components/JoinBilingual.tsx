import { useState } from 'preact/hooks';

interface Props {
  enHtml: string;
  zhHtml: string;
  email: string;
  phone: string;
  office: string;
  address: string;
  addressZh: string;
}

export default function JoinBilingual({
  enHtml,
  zhHtml,
  email,
  phone,
  office,
  address,
  addressZh,
}: Props) {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');

  return (
    <div class="space-y-8">
      {/* Language Switcher Bar */}
      <div
        class="academic-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        <div>
          <p class="font-bold text-base" style={{ color: 'var(--color-heading)' }}>
            {lang === 'zh' ? '語言版本 / Language' : 'Language / 語言版本'}
          </p>
          <p class="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            {lang === 'zh'
              ? '目前顯示繁體中文招生指南，可切換至英文版。'
              : 'Currently viewing the English recruiting guide. Switch to Traditional Chinese anytime.'}
          </p>
        </div>

        <div
          class="inline-flex p-1 rounded-full border self-start sm:self-auto"
          style={{
            borderColor: 'var(--color-border)',
            backgroundColor: 'var(--color-bg)',
          }}
          role="group"
          aria-label="Language toggle"
        >
          <button
            type="button"
            aria-pressed={lang === 'zh'}
            onClick={() => setLang('zh')}
            class="min-h-[40px] px-4 py-1.5 rounded-full text-sm font-bold cursor-pointer transition-colors"
            style={
              lang === 'zh'
                ? { backgroundColor: 'var(--color-primary)', color: 'var(--color-on-primary)' }
                : { backgroundColor: 'transparent', color: 'var(--color-text-muted)' }
            }
          >
            繁體中文
          </button>
          <button
            type="button"
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
            class="min-h-[40px] px-4 py-1.5 rounded-full text-sm font-bold cursor-pointer transition-colors"
            style={
              lang === 'en'
                ? { backgroundColor: 'var(--color-primary)', color: 'var(--color-on-primary)' }
                : { backgroundColor: 'transparent', color: 'var(--color-text-muted)' }
            }
          >
            English
          </button>
        </div>
      </div>

      {/* Main Content + Quick Contact Sidebar */}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <article
          class="lg:col-span-8 academic-card join-prose"
          style={{ backgroundColor: 'var(--color-bg)' }}
          lang={lang === 'zh' ? 'zh-TW' : 'en'}
          dangerouslySetInnerHTML={{ __html: lang === 'zh' ? zhHtml : enHtml }}
        />

        <aside class="lg:col-span-4 space-y-4">
          <div class="academic-card space-y-4">
            <h3 class="text-lg font-bold" style={{ color: 'var(--color-heading)' }}>
              {lang === 'zh' ? '直接聯絡許巍嚴教授' : 'Contact Prof. Wei-Yen Hsu'}
            </h3>
            <div class="section-rule" />
            <div class="space-y-2.5 text-sm">
              <div>
                <p class="font-bold" style={{ color: 'var(--color-heading)' }}>
                  Email
                </p>
                <a href={`mailto:${email}`}>{email}</a>
              </div>
              <div>
                <p class="font-bold" style={{ color: 'var(--color-heading)' }}>
                  {lang === 'zh' ? '研究室分機' : 'Office Phone'}
                </p>
                <p style={{ color: 'var(--color-text)' }}>{phone}</p>
              </div>
              <div>
                <p class="font-bold" style={{ color: 'var(--color-heading)' }}>
                  {lang === 'zh' ? '辦公室與實驗室位置' : 'Office & Lab'}
                </p>
                <p style={{ color: 'var(--color-text)' }}>{office}</p>
                <p class="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  {lang === 'zh' ? addressZh : address}
                </p>
              </div>
            </div>
            <a
              href={`mailto:${email}?subject=${encodeURIComponent(
                lang === 'zh'
                  ? '[申請加入實驗室] 姓名 - 報考／就讀學制'
                  : '[Prospective Student] Name - Degree Program',
              )}`}
              class="btn-pill btn-pill-accent w-full text-center text-sm"
            >
              {lang === 'zh' ? '寄信給許老師' : 'Email Prof. Hsu'}
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
