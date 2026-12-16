import { useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { errorText } from '../api/errors';
import { categories, type CategorySlug } from '../catalog/categories';
import { useDistricts } from '../catalog/hooks';
import { Button } from '../components/Button';
import { CategoryIcon } from '../components/CategoryIcon';
import { BackLink, MasterScreen } from '../components/CustomerScreen';
import { FormError } from '../components/FormError';
import { CameraIcon, CheckIcon, CloseIcon, DocumentIcon } from '../components/icons';
import { LoadError, Loading } from '../components/QueryState';
import { useT } from '../i18n/LanguageProvider';
import {
  MAX_DOCUMENTS,
  useDeleteDocument,
  useMasterProfile,
  useSaveMasterProfile,
  useUploadDocuments,
} from '../master/hooks';
import type { MasterProfile } from '../master/types';
import { pause } from '../motion';
import { districtName } from '../orders/format';

const DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const MAX_ABOUT = 500;

type Problem = 'CATEGORY_INVALID' | 'DISTRICTS_INVALID' | 'documentRequired';

type FileProblem = 'PHOTO_INVALID' | 'DOCUMENT_LIMIT' | 'tooBig';

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

export function ApplicationForm({ profile, onSaved }: { profile: MasterProfile; onSaved?: () => void }) {
  const t = useT();
  const ids = useId();
  const districts = useDistricts();
  const save = useSaveMasterProfile();
  const upload = useUploadDocuments();
  const remove = useDeleteDocument();
  const [chosen, setChosen] = useState<CategorySlug[]>(profile.categories);
  const [places, setPlaces] = useState<number[]>(profile.districtIds);
  const [about, setAbout] = useState(profile.about);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [fileProblem, setFileProblem] = useState<FileProblem | null>(null);
  const [saved, setSaved] = useState(false);
  const documents = profile.documents;
  const full = documents.length >= MAX_DOCUMENTS;
  const locked = profile.status === 'APPROVED';
  const busy = save.isPending || saved;

  const addDocuments = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    let issue: FileProblem | null = null;
    const ready: File[] = [];
    for (const file of files) {
      if (!DOCUMENT_TYPES.includes(file.type)) {
        issue = 'PHOTO_INVALID';
      } else if (file.size > MAX_DOCUMENT_BYTES) {
        issue = 'tooBig';
      } else if (documents.length + ready.length >= MAX_DOCUMENTS) {
        issue = 'DOCUMENT_LIMIT';
      } else {
        ready.push(file);
      }
    }
    setFileProblem(issue);
    if (ready.length > 0) {
      if (problem === 'documentRequired') {
        setProblem(null);
      }
      upload.mutate(ready);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) {
      return;
    }
    const issue: Problem | null =
      chosen.length === 0
        ? 'CATEGORY_INVALID'
        : places.length === 0
          ? 'DISTRICTS_INVALID'
          : documents.length === 0
            ? 'documentRequired'
            : null;
    setProblem(issue);
    if (issue) {
      return;
    }
    const order = categories.map((category) => category.slug).filter((slug) => chosen.includes(slug));
    save.mutate(
      { categories: order, districtIds: [...places].sort((a, b) => a - b), about: about.trim() },
      {
        onSuccess: async () => {
          setSaved(true);
          await pause(600);
          onSaved?.();
        },
      },
    );
  };

  const problemText =
    problem === 'documentRequired'
      ? t.master.application.documentRequired
      : problem
        ? t.errors[problem]
        : undefined;
  const fileText =
    fileProblem === 'tooBig'
      ? t.order.photoTooBig
      : fileProblem
        ? t.errors[fileProblem]
        : upload.error
          ? errorText(upload.error, t)
          : remove.error
            ? errorText(remove.error, t)
            : undefined;

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
        <legend className="mb-3 p-0 font-display text-lg leading-snug font-semibold">
          {t.master.application.categories}
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {categories.map((category) => {
            const on = chosen.includes(category.slug);
            return (
              <label
                key={category.slug}
                className={`press relative box-border flex min-h-[132px] cursor-pointer flex-col gap-2 rounded-[22px] p-3.5 transition-colors duration-300 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2 ${
                  on
                    ? 'bg-gradient-to-br from-[color-mix(in_srgb,var(--color-brand)_95%,white)] to-[color-mix(in_srgb,var(--color-brand)_80%,black)] text-on-brand shadow-[0_18px_34px_-16px_color-mix(in_srgb,var(--color-brand)_90%,transparent)]'
                    : 'glass text-ink'
                }`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => {
                    setChosen((list) => toggle(list, category.slug));
                    if (problem === 'CATEGORY_INVALID') {
                      setProblem(null);
                    }
                  }}
                  className="sr-only"
                />
                <span
                  className={`flex size-11 items-center justify-center rounded-[13px] ${
                    on ? 'bg-accent text-on-accent' : 'bg-brand-tint text-brand-ink'
                  }`}
                >
                  <CategoryIcon slug={category.slug} size={22} />
                </span>
                <span className="font-display text-lg leading-snug font-semibold">
                  {t.categories.titles[category.titleKey]}
                </span>
                <span className={`text-[13px] leading-snug ${on ? 'text-on-brand' : 'text-muted'}`}>
                  {t.categories.subtitles[category.subtitleKey]}
                </span>
                {on && (
                  <span
                    aria-hidden="true"
                    className="pop absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-accent text-on-accent"
                  >
                    <CheckIcon size={13} />
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="m-0 flex flex-col border-0 p-0">
        <legend className="mb-3 p-0 font-display text-lg leading-snug font-semibold">
          {t.master.application.districts}
        </legend>
        {districts.isPending ? (
          <Loading />
        ) : districts.isError ? (
          <LoadError error={districts.error} onRetry={() => districts.refetch()} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {districts.data.map((district) => {
              const on = places.includes(district.id);
              return (
                <label
                  key={district.id}
                  className={`press box-border flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
                    on ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface/75 text-ink'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => {
                      setPlaces((list) => toggle(list, district.id));
                      if (problem === 'DISTRICTS_INVALID') {
                        setProblem(null);
                      }
                    }}
                    className="sr-only"
                  />
                  {on && <CheckIcon size={13} />}
                  {districtName(district.id, districts.data, t)}
                </label>
              );
            })}
          </div>
        )}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${ids}-about`} className="font-display text-lg leading-snug font-semibold">
          {t.master.application.about}
        </label>
        <textarea
          id={`${ids}-about`}
          value={about}
          onChange={(event) => setAbout(event.target.value)}
          rows={4}
          maxLength={MAX_ABOUT}
          aria-describedby={`${ids}-about-hint`}
          className="box-border w-full resize-none rounded-[14px] border border-line-strong bg-surface/75 px-4 py-3 font-sans text-base text-ink outline-none focus:border-brand-ink focus:ring-2 focus:ring-brand/30"
        />
        <p id={`${ids}-about-hint`} className="m-0 flex justify-between gap-3 text-sm text-muted">
          <span>{t.master.application.aboutHint}</span>
          <span className="shrink-0 tabular-nums">
            {about.length}/{MAX_ABOUT}
          </span>
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="m-0 font-display text-lg leading-snug font-semibold">
          {t.master.application.documents}
        </h2>
        <label
          className={`glass box-border flex min-h-16 cursor-pointer items-center gap-3 rounded-[18px] p-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
            full || upload.isPending ? 'cursor-not-allowed opacity-60' : ''
          }`}
        >
          <input
            type="file"
            accept={DOCUMENT_TYPES.join(',')}
            multiple
            onChange={addDocuments}
            disabled={full || upload.isPending}
            aria-describedby={`${ids}-docs-hint`}
            className="sr-only"
          />
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-brand-tint text-brand-ink">
            {upload.isPending ? (
              <span
                aria-hidden="true"
                className="size-5 animate-spin rounded-full border-[2.5px] border-current border-t-transparent"
              />
            ) : (
              <CameraIcon />
            )}
          </span>
          <span className="flex flex-col">
            <span className="text-base font-semibold">
              {upload.isPending ? t.master.application.uploading : t.master.application.addDocument}
            </span>
            <span id={`${ids}-docs-hint`} className="text-sm text-muted">
              {t.master.application.documentsHint}
            </span>
          </span>
        </label>
        {documents.length > 0 && (
          <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
            {documents.map((document, index) => {
              const name = t.master.application.document(String(index + 1));
              return (
                <li
                  key={document.id}
                  className="pop relative box-border flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[14px] bg-brand-tint text-brand-ink"
                >
                  <DocumentIcon size={26} />
                  <span className="text-sm font-semibold">{name}</span>
                  {!locked && (
                    <button
                      type="button"
                      onClick={() => remove.mutate(document.id)}
                      disabled={remove.isPending}
                      aria-label={t.master.application.removeDocument(String(index + 1))}
                      className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-full border-0 bg-transparent p-0 disabled:opacity-60"
                    >
                      <span className="flex size-7 items-center justify-center rounded-full bg-[#0b1b3f]/70 text-white">
                        <CloseIcon size={14} />
                      </span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <FormError message={fileText} />
      </div>

      <FormError message={problemText ?? (save.error ? errorText(save.error, t) : undefined)} />
      <Button type="submit" variant="primary" busy={save.isPending} done={saved} disabled={busy}>
        {t.master.application.submit}
      </Button>
    </form>
  );
}

export default function MasterApplicationPage() {
  const t = useT();
  const navigate = useNavigate();
  const profile = useMasterProfile();
  return (
    <MasterScreen title={t.master.application.title}>
      <BackLink to="/usta">{t.master.nav.available}</BackLink>
      <h1 className="m-0 font-display text-[26px] leading-tight font-bold tracking-tight">
        {t.master.application.title}
      </h1>
      {profile.isPending ? (
        <Loading />
      ) : profile.isError ? (
        <LoadError error={profile.error} onRetry={() => profile.refetch()} />
      ) : (
        <ApplicationForm profile={profile.data} onSaved={() => navigate('/usta', { replace: true })} />
      )}
    </MasterScreen>
  );
}
