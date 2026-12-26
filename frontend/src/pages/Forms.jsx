import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, apiMessage, fetchAll, responseData, storageUrl } from '../shared/api.js';
import { Button, FormError, FormField, Icon, LinkButton, Page } from '../components/Ui.jsx';
import { localDateTime } from '../shared/format.js';
import { PasswordInput } from '../user/UserUi.jsx';

const formConfig = {
  user: { resource: 'users', destination: '/admin/users', labels: ['Create user', 'Edit user'] },
  challenge: { resource: 'challenges', destination: '/admin/challenges', labels: ['Create challenge', 'Edit challenge'] },
  appointment: { resource: 'appointments', destination: '/admin/appointments', labels: ['Schedule appointment', 'Edit appointment'] },
  'shop-item': { resource: 'shop-items', destination: '/admin/shop-items', labels: ['Create shop item', 'Edit shop item'] },
};

function useEditRecord(path) {
  const id = new URLSearchParams(window.location.search).get('id');
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return undefined;
    let current = true;
    api(`${path}/${encodeURIComponent(id)}`).then((response) => {
      if (current) setRecord(responseData(response));
    }).catch((requestError) => {
      if (current) setError(apiMessage(requestError));
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [id, path]);

  return { id, record, loading, error };
}

function FormFrame({ kind, id, title, eyebrow, description, backHref, backLabel, error, onSubmit, busy, children }) {
  const labels = formConfig[kind].labels;
  const heading = title || (id ? labels[1] : labels[0]);
  return <Page narrow>
    <header className="admin-page-header"><div><Link className="inline-flex items-center gap-1 text-sm font-medium text-secondary hover:text-primary" to={backHref}><Icon className="text-base">arrow_back</Icon>{backLabel}</Link><p className="admin-eyebrow mt-4">{eyebrow}</p><h1 className="admin-page-heading">{heading}</h1><p className="admin-page-description">{description}</p></div></header>
    <form method="post" action="#" onSubmit={onSubmit} encType="multipart/form-data" className="admin-panel admin-form-card">
      <FormError>{error}</FormError>{children}
      <div className="admin-form-actions"><Button variant="primary" type="submit" disabled={busy}><Icon className="text-lg">save</Icon><span>{busy ? 'Saving…' : id ? 'Save changes' : labels[0]}</span></Button><LinkButton to={backHref} variant="secondary">Cancel</LinkButton></div>
    </form>
  </Page>;
}

function useSubmit(kind, id, onSaved = () => {}) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const config = formConfig[kind];
  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');
    setBusy(true);
    const data = new FormData(form);
    if (kind === 'challenge') {
      for (const [name, value] of [...data.entries()]) {
        const match = name.match(/^tasks\[(\d+)\]\[skills\]$/);
        if (!match || typeof value !== 'string') continue;
        data.delete(name);
        value.split(',').map((skill) => skill.trim()).filter(Boolean).forEach((skill) => {
          data.append(`tasks[${match[1]}][skills][]`, skill);
        });
      }
    }
    let path = config.resource;
    if (id) {
      data.append('_method', 'PUT');
      path = `${config.resource}/${encodeURIComponent(id)}`;
    }
    try {
      await api(path, { method: 'POST', data });
      onSaved();
      navigate(config.destination);
    } catch (requestError) {
      setError(apiMessage(requestError));
      form.querySelector('[data-form-error]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      setBusy(false);
    }
  };
  return { error, setError, busy, submit };
}

function FormSection({ title, copy, children, first = false }) {
  return <section className={`admin-form-section${first ? ' !mt-0 !border-0 !pt-0' : ''}`}><h2 className="admin-form-section-heading">{title}</h2>{copy && <p className="admin-form-section-copy">{copy}</p>}{children}</section>;
}

export function UserFormPage() {
  const form = useEditRecord('users');
  const action = useSubmit('user', form.id);
  const edit = Boolean(form.id);
  if (form.loading) return <Page narrow><p className="admin-panel-copy">Loading user…</p></Page>;

  return <FormFrame kind="user" id={form.id} eyebrow="People" description={edit ? 'Update account access and learning progress.' : 'Set up a new learner or administrator account.'} backHref="/admin/users" backLabel="Back to users" error={action.error || form.error} busy={action.busy} onSubmit={action.submit}>
    <FormSection first title="Account details" copy="Name and sign-in information for this account.">
      <div className="admin-form-grid">
        <FormField label="Full name"><input className="form-control" name="name" autoComplete="name" maxLength="255" defaultValue={form.record?.name || ''} required /></FormField>
        <FormField label="Email address"><input className="form-control" type="email" name="email" autoComplete="email" maxLength="255" defaultValue={form.record?.email || ''} required /></FormField>
        <FormField label={<>Password {edit && <span>(optional)</span>}</>} help={edit ? 'Leave blank to keep the current password.' : 'Use at least 8 characters.'}><PasswordInput inputClassName="form-control" name="password" autoComplete="new-password" minLength={8} required={!edit} /></FormField>
        <FormField label="Role"><select className="form-control" name="role" defaultValue={form.record?.role || 'user'} required><option value="user">Learner</option><option value="admin">Administrator</option></select></FormField>
        <FormField label="Profile picture" help="PNG, JPG, or WEBP. Maximum 2 MB." wide><input className="form-control" type="file" name="profile_pic" accept="image/png,image/jpeg,image/webp" /></FormField>
        {form.record?.profile_pic && <div className="admin-form-field admin-form-field--wide"><span className="admin-form-label">Current picture</span><img src={storageUrl(form.record.profile_pic)} alt="Current profile picture" className="mt-2 h-16 w-16 rounded-full border border-white/10 object-cover" /></div>}
      </div>
    </FormSection>
    <FormSection title="Learning progress" copy="Adjust the account’s level, rewards, and plan.">
      <div className="admin-form-grid">
        <FormField label="Level"><input className="form-control" type="number" min="1" step="1" name="level" defaultValue={form.record?.level ?? 1} required /></FormField>
        <FormField label="Experience points"><input className="form-control" type="number" min="0" step="1" name="xp" defaultValue={form.record?.xp ?? 0} required /></FormField>
        <FormField label="Coins"><input className="form-control" type="number" min="0" step="1" name="coins" defaultValue={form.record?.coins ?? 0} required /></FormField>
        <FormField label="Evaluation points"><input className="form-control" type="number" min={form.record?.reserved_evaluation_points ?? 0} step="1" name="evaluation_points" defaultValue={form.record?.evaluation_points ?? form.record?.reserved_evaluation_points ?? 5} required /></FormField>
        <FormField label="Plan" wide><input className="form-control" name="plan" defaultValue={form.record?.plan || 'free'} maxLength="40" required /></FormField>
      </div>
    </FormSection>
  </FormFrame>;
}

export function ShopItemFormPage() {
  const form = useEditRecord('shop-items');
  const action = useSubmit('shop-item', form.id);
  const edit = Boolean(form.id);
  if (form.loading) return <Page narrow><p className="admin-panel-copy">Loading shop item…</p></Page>;

  return <FormFrame kind="shop-item" id={form.id} eyebrow="Rewards catalog" description="Set the item type, price, and visibility in the learner store." backHref="/admin/shop-items" backLabel="Back to shop items" error={action.error || form.error} busy={action.busy} onSubmit={action.submit}>
    <div className="admin-form-grid">
      <FormField label="Item name" wide><input className="form-control" name="name" maxLength="255" defaultValue={form.record?.name || ''} required /></FormField>
      <FormField label="Type"><select className="form-control" name="type" defaultValue={form.record?.type || 'sticker'} required><option value="theme">Theme</option><option value="sticker">Sticker</option><option value="avatar">Avatar</option></select></FormField>
      <FormField label="Description" wide><textarea className="form-control" name="description" rows="3" maxLength="2000" defaultValue={form.record?.description || ''} /></FormField>
      <FormField label="Theme background"><input className="form-control" type="color" name="theme_config[background]" defaultValue={form.record?.theme_config?.background || '#101827'} /></FormField>
      <FormField label="Theme accent"><input className="form-control" type="color" name="theme_config[accent]" defaultValue={form.record?.theme_config?.accent || '#60a5fa'} /></FormField>
      <FormField label="Cost currency"><select className="form-control" name="currency" defaultValue={form.record?.currency || 'coins'} required><option value="coins">COINS</option><option value="xp">XP</option></select></FormField>
      <FormField label="Price"><input className="form-control" type="number" min="0" step="1" name="price" defaultValue={form.record?.price ?? 0} required /></FormField>
      <FormField label={<>Item image {edit && <span>(optional)</span>}</>} help={<>PNG, JPG, or WEBP. Maximum 4 MB. {edit && 'Leave empty to keep the current image.'}</>} wide><input className="form-control" type="file" name="image" accept="image/png,image/jpeg,image/webp" required={!edit} /></FormField>
      {form.record?.image && <div className="admin-form-field admin-form-field--wide"><span className="admin-form-label">Current image</span><img src={storageUrl(form.record.image)} alt="Current shop item" className="mt-2 h-28 w-28 rounded-xl border border-white/10 object-cover" /></div>}
      <label className="form-check-row admin-form-field--wide rounded-xl border border-white/10 bg-surface-container-high/60 p-4"><input type="hidden" name="is_active" value="0" /><input type="checkbox" name="is_active" value="1" defaultChecked={form.record ? Boolean(Number(form.record.is_active)) : true} /><span><span className="block font-medium">Available in the shop</span><span className="mt-1 block text-xs text-on-surface-variant">Hide this item from learners while keeping it in the catalog.</span></span></label>
    </div>
  </FormFrame>;
}

function tomorrowDate() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return localDateTime(tomorrow).date;
}

export function AppointmentFormPage() {
  const editForm = useEditRecord('appointments');
  const action = useSubmit('appointment', editForm.id);
  const [people, setPeople] = useState([]);
  const [peopleError, setPeopleError] = useState('');
  const [peopleLoaded, setPeopleLoaded] = useState(false);
  const start = localDateTime(editForm.record?.start_date ? new Date(editForm.record.start_date) : null);
  const end = localDateTime(editForm.record?.end_date ? new Date(editForm.record.end_date) : null);

  useEffect(() => {
    let current = true;
    fetchAll('users').then((users) => {
      if (current) setPeople(users);
    }).catch((error) => {
      if (current) setPeopleError(apiMessage(error));
    }).finally(() => {
      if (current) setPeopleLoaded(true);
    });
    return () => { current = false; };
  }, []);

  if (editForm.loading || !peopleLoaded) return <Page narrow><p className="admin-panel-copy">Loading appointment…</p></Page>;
  return <FormFrame kind="appointment" id={editForm.id} eyebrow="Coaching schedule" description="Choose a time and the two participants for the evaluation." backHref="/admin/appointments" backLabel="Back to appointments" error={action.error || editForm.error || peopleError} busy={action.busy} onSubmit={action.submit}>
    <FormSection first title="Session time" copy="Appointments use 30-minute increments."><div className="admin-form-grid"><FormField label="Date" wide><input className="form-control" type="date" min={tomorrowDate()} name="date" defaultValue={start.date} required /></FormField><FormField label="Start time" help="Choose a 30-minute interval."><input className="form-control" type="time" step="1800" name="start_time" defaultValue={start.time} required /></FormField><FormField label="End time" help="Must be after the start time."><input className="form-control" type="time" step="1800" name="end_time" defaultValue={end.time} required /></FormField></div></FormSection>
    <FormSection title="Participants" copy="The evaluator and learner cannot be the same person."><div className="admin-form-grid"><FormField label="Evaluator"><select className="form-control" name="evaluator_id" defaultValue={editForm.record?.evaluator_id || ''} required><option value="">{people.length ? 'Select evaluator' : 'Loading evaluators…'}</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name} · {String(person.role || '').toUpperCase()}</option>)}</select></FormField><FormField label="Learner"><select className="form-control" name="user_id" defaultValue={editForm.record?.user_id || ''} required><option value="">{people.length ? 'Select learner' : 'Loading learners…'}</option>{people.filter((person) => person.role === 'user').map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></FormField><FormField label="Google Meet URL" wide><input className="form-control" type="url" name="google_meet_link" placeholder="https://meet.google.com/..." defaultValue={editForm.record?.google_meet_link || ''} /></FormField></div></FormSection>
  </FormFrame>;
}

function ChallengeGenerator({ formRef }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [cover, setCover] = useState('');
  const [generationError, setGenerationError] = useState('');

  async function generate(event) {
    event.preventDefault();
    const generator = event.currentTarget;
    const websiteUrl = String(generator.elements.namedItem('website_url').value || '').trim();
    const files = Array.from(generator.elements.namedItem('screenshots').files || []);
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!websiteUrl && !files.length) {
      setGenerationError('Add a public website URL, upload screenshots, or use both.');
      generator.elements.namedItem('website_url').focus();
      return;
    }
    if (files.length > 3 || files.some((file) => !allowed.includes(file.type) || file.size > 2 * 1024 * 1024)) {
      setGenerationError('Choose up to three PNG, JPG, or WEBP screenshots, 2 MB each.');
      return;
    }
    setGenerationError('');
    setBusy(true);
    setMessage('');
    const payload = new FormData();
    payload.append('website_url', websiteUrl);
    files.forEach((file) => payload.append('screenshots[]', file, file.name));
    try {
      const result = await api('/challenges/generate', { method: 'POST', data: payload });
      const challenge = result.challenge || {};
      const form = formRef.current;
      if (challenge.cover_image) setCover(challenge.cover_image);
      if (form) {
        form.elements.namedItem('title').value = challenge.title || '';
        form.elements.namedItem('description').value = challenge.description || '';
        form.elements.namedItem('difficulty').value = challenge.difficulty || 'medium';
        for (let index = 0; index < 3; index += 1) {
          const task = challenge.tasks?.[index] || {};
          form.elements.namedItem(`tasks[${index}][description]`).value = task.description || '';
          form.elements.namedItem(`tasks[${index}][skills]`).value = Array.isArray(task.skills) ? task.skills.join(', ') : (task.skills || '');
        }
      }
      setMessage(result.notice || 'Draft added to the challenge form. Review and edit it before saving.');
      setIsError(false);
      form?.elements.namedItem('title').focus({ preventScroll: true });
    } catch (error) {
      setMessage(apiMessage(error));
      setIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return <form className="admin-panel admin-form-card" onSubmit={generate}>
    <FormError>{generationError}</FormError>
    <div className="mb-4 flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-container/15 text-secondary"><Icon>auto_awesome</Icon></span><div><p className="admin-eyebrow">Local Ollama generator</p><h2 className="mt-1 text-lg font-semibold">Start from a website</h2><p className="mt-1 text-sm text-on-surface-variant">Generate from a public URL. Screenshots need an Ollama vision model configured on the server.</p></div></div>
    <div className="admin-form-grid"><FormField label="Public website URL"><input className="form-control" name="website_url" type="url" inputMode="url" placeholder="https://example.com" /></FormField><FormField label="Screenshots" help="Up to three PNG, JPG, or WEBP images, 2 MB each."><input className="form-control" name="screenshots" type="file" accept="image/png,image/jpeg,image/webp" multiple /></FormField><div className="admin-form-field admin-form-field--wide flex flex-wrap items-center gap-3"><Button variant="secondary" type="submit" disabled={busy}><Icon className={busy ? 'animate-spin text-lg' : 'text-lg'}>{busy ? 'progress_activity' : 'auto_awesome'}</Icon>{busy ? 'Generating draft…' : 'Generate draft'}</Button>{message && <p className={`text-sm ${isError ? 'text-error' : 'text-secondary'}`} role="status" aria-live="polite">{message}</p>}</div></div>
    {cover && <div className="admin-form-field admin-form-field--wide mt-4"><span className="admin-form-label">AI generated cover preview</span><img src={cover} alt="Generated challenge cover preview" className="max-h-56 w-full rounded-xl border border-white/10 object-cover" /></div>}
  </form>;
}

export function ChallengeFormPage() {
  const editForm = useEditRecord('challenges');
  const action = useSubmit('challenge', editForm.id);
  const [owners, setOwners] = useState([]);
  const [ownersError, setOwnersError] = useState('');
  const [ownersLoaded, setOwnersLoaded] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {
    let current = true;
    fetchAll('users').then((users) => {
      if (current) setOwners(users);
    }).catch((error) => {
      if (current) setOwnersError(apiMessage(error));
    }).finally(() => {
      if (current) setOwnersLoaded(true);
    });
    return () => { current = false; };
  }, []);

  if (editForm.loading || !ownersLoaded) return <Page narrow><p className="admin-panel-copy">Loading challenge…</p></Page>;
  const tasks = Array.isArray(editForm.record?.tasks) ? editForm.record.tasks : [];
  const edit = Boolean(editForm.id);
  const actionError = action.error || editForm.error || ownersError;

  return <Page narrow>
    <header className="admin-page-header"><div><Link className="inline-flex items-center gap-1 text-sm font-medium text-secondary hover:text-primary" to="/admin/challenges"><Icon className="text-base">arrow_back</Icon>Back to challenges</Link><p className="admin-eyebrow mt-4">Learning library</p><h1 className="admin-page-heading">{edit ? 'Edit challenge' : 'Create challenge'}</h1><p className="admin-page-description">{edit ? 'Update the challenge brief, owner, and tasks.' : 'Add a clear frontend project and three guided tasks.'}</p></div></header>
    {!edit && <ChallengeGenerator formRef={formRef} />}
    <form ref={formRef} method="post" action="#" onSubmit={action.submit} encType="multipart/form-data" className="admin-panel admin-form-card">
      <FormError>{actionError}</FormError>
      <FormSection first title="Challenge brief" copy="Describe what learners should build and how they can tell when it is complete."><div className="admin-form-grid">
        <FormField label="Title" wide><input className="form-control" name="title" maxLength="255" defaultValue={editForm.record?.title || ''} required /></FormField>
        <FormField label="Description" wide><textarea className="form-control" name="description" rows="5" defaultValue={editForm.record?.description || ''} required /></FormField>
        <FormField label="Difficulty"><select className="form-control" name="difficulty" defaultValue={editForm.record?.difficulty || 'medium'} required><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></FormField>
        <FormField label="Visibility" help="Only published challenges appear in the learner library."><select className="form-control" name="status" defaultValue={editForm.record?.status || 'draft'}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></FormField>
        <FormField label="Owner"><select className="form-control" name="user_id" defaultValue={editForm.record?.user_id || ''}><option value="">Unassigned</option>{owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.name}</option>)}</select></FormField>
        <FormField label={<>Cover image {edit && <span>(optional)</span>}</>} help="PNG, JPG, or WEBP. Maximum 4 MB. Leave empty to keep the current image." wide><input className="form-control" type="file" name="image" accept="image/png,image/jpeg,image/webp" /></FormField>
        {editForm.record?.image && <div className="admin-form-field admin-form-field--wide"><span className="admin-form-label">Current image</span><img src={storageUrl(editForm.record.image)} alt="Current challenge cover" className="mt-2 max-h-48 w-fit rounded-xl border border-white/10 object-cover" /></div>}
      </div></FormSection>
      <FormSection title="Learning tasks" copy="Add three steps in the order learners should complete them."><div className="grid gap-3">{[0, 1, 2].map((index) => { const task = tasks[index] || {}; const skills = Array.isArray(task.skills) ? task.skills.join(', ') : ''; return <fieldset className="generator-task grid gap-3" key={index}><legend className="px-1 text-sm font-semibold text-secondary">Task {index + 1}</legend><FormField label="Description"><textarea className="form-control" name={`tasks[${index}][description]`} rows="2" defaultValue={task.description || ''} required /></FormField><div className="admin-form-grid"><FormField label="Skills" help={index === 0 ? 'Separate skill tags with commas.' : undefined}><input className="form-control" name={`tasks[${index}][skills]`} defaultValue={skills} placeholder="HTML, CSS, layout" /></FormField><FormField label="Status"><select className="form-control" name={`tasks[${index}][status]`} defaultValue={task.status || 'incomplete'} required><option value="incomplete">Incomplete</option><option value="complete">Complete</option></select></FormField></div></fieldset>; })}</div></FormSection>
      <div className="admin-form-actions"><Button variant="primary" type="submit" disabled={action.busy}><Icon className="text-lg">save</Icon><span>{action.busy ? 'Saving…' : edit ? 'Save changes' : 'Create challenge'}</span></Button><LinkButton to="/admin/challenges">Cancel</LinkButton></div>
    </form>
  </Page>;
}
