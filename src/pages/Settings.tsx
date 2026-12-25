/** The Settings window: sections on the left, one of them on the right. Every change is saved at once. */
import { useRef, useState } from 'preact/hooks';
import { api } from '../api';
import { ZOOMS, type Settings } from '../api/types';
import { formatNumber, LANGUAGES, t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { formatAgo } from '../lib/format';
import { manualUrl, OWNER_URL, REPO_URL } from '../state/commands';
import { confirm } from '../state/dialogs';
import { loadPackages, refreshStatus, status } from '../state/device';
import { saveSettings, settings } from '../state/settings';
import { toast } from '../state/toasts';
import { settingsSection, type SettingsSection } from '../state/ui';
import { Button } from '../components/Button';
import { Icon, Mark } from '../components/Icon';
import { IconButton } from '../components/IconButton';
import { KeyList } from '../components/Keys';
import { arrowKeys, Segmented } from '../components/Misc';
import { useModal } from '../components/modal';
import { Switch } from '../components/Switch';
import { ThemePicker } from '../components/ThemePicker';
import { UpdatePanel } from '../components/UpdatePanel';

const COMMUNITY_PAGE = 'https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation';
const save = (patch: Partial<Settings>) => void saveSettings(patch);

function Appearance({ s }: { s: Settings }) {
  return (
    <>
      <h4 class="group">{t('settings.theme')}</h4>
      <ThemePicker value={s.theme} onChange={(theme) => save({ theme })} />
      <h4 class="group">{t('settings.zoom')}</h4>
      <div class="actions">
        <Segmented label={t('settings.zoom')} value={s.zoom} onChange={(zoom) => save({ zoom })} options={ZOOMS.map((value) => ({ value, label: `${value} %` }))} />
      </div>
      <p class="note">{t('settings.zoomHint')}</p>
      <h4 class="group">{t('settings.window')}</h4>
      <Switch checked={s.ownTitleBar} onChange={(ownTitleBar) => save({ ownTitleBar })} label={t('settings.ownTitleBar')} hint={t('settings.ownTitleBarHint')} />
      <Switch checked={s.fillScreen} onChange={(fillScreen) => save({ fillScreen })} label={t('settings.fillScreen')} hint={t('settings.fillScreenHint')} />
      <h4 class="group">{t('settings.language')}</h4>
      <Segmented
        label={t('settings.language')}
        value={s.language}
        onChange={(language) => save({ language })}
        options={[{ value: 'system' as const, label: t('settings.languageSystem') }, ...LANGUAGES.map((l) => ({ value: l.code as Settings['language'], label: l.nativeName }))]}
      />
    </>
  );
}

function Safety({ s }: { s: Settings }) {
  const setExpert = async (on: boolean) => {
    if (on) {
      const ok = await confirm({
        title: t('settings.expertTitle'),
        body: t('settings.expertBody'),
        confirmLabel: t('settings.expertConfirm'),
        cancelLabel: t('common.cancel'),
        danger: true,
      });
      if (!ok) return;
    }
    if (await saveSettings({ expertMode: on })) void loadPackages();
  };
  return (
    <>
      <Switch checked={s.expertMode} onChange={(v) => void setExpert(v)} label={t('settings.expert')} hint={t('settings.expertHint')} />
      <h4 class="group">{t('settings.always')}</h4>
      <p class="setting-text">{t('settings.alwaysBody')}</p>
    </>
  );
}

function PackageList({ s }: { s: Settings }) {
  const [busy, setBusy] = useState(false);
  const k = status.value?.knowledge;
  const setCommunity = async (communityList: boolean) => {
    if (!(await saveSettings({ communityList }))) return;
    await refreshStatus();
    void loadPackages();
  };
  const refresh = async () => {
    setBusy(true);
    try {
      const now = await api.refreshKnowledge();
      toast(t('settings.listUpdated', { count: formatNumber(now.packages) }), { tone: 'ok' });
      await refreshStatus();
      void loadPackages();
    } catch (e) {
      toast(errorMessage(e), { tone: 'warn' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Switch checked={s.communityList} onChange={(v) => void setCommunity(v)} label={t('settings.community')} hint={t('settings.communityHint')} />
      <h4 class="group">{t('settings.inUse')}</h4>
      {k ? (
        <p class="setting-text">
          {k.source === 'community'
            ? t('settings.listCommunity', { count: formatNumber(k.packages), ago: formatAgo(k.fetchedAt, Date.now()) })
            : t('settings.listBuiltin', { count: formatNumber(k.packages) })}
        </p>
      ) : null}
      <div class="actions">
        <Button icon="refresh" onClick={() => void refresh()} disabled={busy || !s.communityList} title={s.communityList ? undefined : t('settings.listOff')}>
          {t('settings.updateList')}
        </Button>
        <Button icon="external" title={COMMUNITY_PAGE} onClick={() => void api.openUrl(COMMUNITY_PAGE)}>
          {t('settings.communityPage')}
        </Button>
      </div>
    </>
  );
}

function Adb({ s }: { s: Settings }) {
  const [path, setPath] = useState(s.adbPath);
  const [wrong, setWrong] = useState<string | null>(null);
  const adb = status.value?.adb;
  // Saved when the field is left or on Enter. A path that does not lead to adb is said below, and
  // the one that worked stays.
  const change = async (typed: string) => {
    const before = s.adbPath;
    setWrong(null);
    if (typed.trim() === before) return;
    if (!(await saveSettings({ adbPath: typed }))) return;
    // A question that was already on its way still speaks of the old path.
    await refreshStatus();
    await refreshStatus();
    const problem = status.value?.adbProblem;
    if (problem?.code === 'broken' && settings.value?.adbPath) {
      setWrong(t('settings.adbWrong', { detail: problem.detail }));
      await saveSettings({ adbPath: before });
      await refreshStatus();
    } else setPath(settings.value?.adbPath ?? '');
  };
  return (
    <>
      <h4 class="group">{t('settings.inUse')}</h4>
      <p class="setting-text">
        {adb ? t('settings.adbInUse', { version: adb.version, source: t(`settings.adbSource.${adb.source}`) }) : t('settings.adbNone')}
        {adb ? <span class="note mono">{adb.path}</span> : null}
      </p>
      <h4 class="group">{t('settings.adbOther')}</h4>
      <div class="setting-line">
        <label for="adb-path">{t('settings.adbPath')}</label>
        <input
          id="adb-path"
          class="bg-input mono"
          value={path}
          placeholder={t('settings.adbPathPlaceholder')}
          spellcheck={false}
          autocomplete="off"
          aria-invalid={!!wrong}
          aria-describedby="adb-path-note"
          onInput={(e) => setPath(e.currentTarget.value)}
          onChange={(e) => void change(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
        />
      </div>
      <p class={`note ${wrong ? 'tone-warn' : ''}`} id="adb-path-note" role={wrong ? 'alert' : undefined}>
        {wrong ?? t('settings.adbPathHint')}
      </p>
    </>
  );
}

function About({ s }: { s: Settings }) {
  const link = (url: string, text: string) => (
    <Button title={url} onClick={() => void api.openUrl(url)}>
      {text}
    </Button>
  );
  return (
    <>
      <div class="about-head">
        <span class="about-tile">
          <Mark size={32} />
        </span>
        <div>
          <h4 class="about-name">
            adbDebloat<span>{t('about.longName')}</span>
          </h4>
          <p class="about-version">{t('about.version', { version: __APP_VERSION__ })}</p>
        </div>
      </div>
      <UpdatePanel />
      <Switch checked={s.checkUpdates} onChange={(checkUpdates) => save({ checkUpdates })} label={t('settings.checkUpdates')} hint={t('settings.checkUpdatesHint')} />
      <p class="about-text">{t('about.body')}</p>
      <p class="about-text">
        <span class="muted">{t('about.madeBy')}</span> <b>bugra</b>
      </p>
      <div class="actions">
        {link(OWNER_URL, 'github.com/bugragungoz')}
        {link(REPO_URL, t('about.project'))}
        {link(manualUrl(), t('commands.manual'))}
      </div>
      <h4 class="group">{t('about.keys')}</h4>
      <KeyList only={['find', 'settings', 'read', 'undo', 'apps', 'history', 'fullscreen', 'larger', 'keys']} />
      <p class="note about-text">{t('about.builtWith')}</p>
      <p class="note about-text">{t('about.themes')}</p>
    </>
  );
}

const SECTIONS: { id: SettingsSection; icon: string; view: (p: { s: Settings }) => preact.JSX.Element }[] = [
  { id: 'appearance', icon: 'appearance', view: Appearance },
  { id: 'safety', icon: 'shield', view: Safety },
  { id: 'list', icon: 'list', view: PackageList },
  { id: 'adb', icon: 'tool', view: Adb },
  { id: 'about', icon: 'phone', view: About },
];

export function SettingsWindow() {
  const ref = useRef<HTMLDivElement>(null);
  const close = () => (settingsSection.value = null);
  useModal(ref, close, false, '[aria-current]');
  const s = settings.value;
  const section = SECTIONS.find((x) => x.id === settingsSection.value)!;
  const View = section.view;
  return (
    <div class="bg-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={ref} class="dialog-frame settings" role="dialog" aria-modal="true" aria-label={t('settings.title')}>
        <nav class="settings-nav" aria-label={t('settings.sections')} onKeyDown={arrowKeys}>
          <h2 class="dialog-title">{t('settings.title')}</h2>
          {SECTIONS.map((x) => (
            <button key={x.id} type="button" aria-current={x === section ? 'page' : undefined} aria-label={t(`settings.${x.id}`)} title={t(`settings.${x.id}`)} onClick={() => (settingsSection.value = x.id)}>
              {x.id === 'about' ? <Mark size={17} /> : <Icon name={x.icon} />}
              <span class="label">{t(`settings.${x.id}`)}</span>
            </button>
          ))}
          <small>adbDebloat {__APP_VERSION__}</small>
        </nav>
        <div class="settings-main">
          <header class="settings-head">
            <div>
              <h3 class="dialog-title">{t(`settings.${section.id}`)}</h3>
              <p class="note">{t(`settings.intro.${section.id}`)}</p>
            </div>
            <IconButton label={t('common.closeKey')} icon="close" onClick={close} />
          </header>
          {/* A new element for each section, so each one opens at its top. */}
          <div class="settings-scroll" key={section.id}>
            {s ? <View s={s} /> : null}
          </div>
          <footer class="settings-foot">
            <span class="note">{t('settings.savedAsYouGo')}</span>
            <Button variant="primary" onClick={close}>
              {t('common.done')}
            </Button>
          </footer>
        </div>
      </div>
    </div>
  );
}
