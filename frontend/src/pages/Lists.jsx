import { api, apiMessage, storageUrl } from '../shared/api.js';
import { ActionCell, Badge, LinkButton, TablePanel } from '../components/Ui.jsx';
import usePagedList from '../shared/usePagedList.js';
import { formatDate, initials, isTrue } from '../shared/format.js';
import { useAdminUi } from '../store.js';

function Actions({ type, row, onDelete, setMessage }) {
  const id = encodeURIComponent(row.id);
  const edit = type === 'user' ? `/admin/users/form?id=${id}`
    : type === 'challenge' ? `/admin/challenges/form?id=${id}`
      : type === 'appointment' ? `/admin/appointments/form?id=${id}` : `/admin/shop-items/form?id=${id}`;
  const view = type === 'user' ? `/admin/records/details?type=user&id=${id}`
    : type === 'challenge' ? `/admin/challenges/details?id=${id}`
      : type === 'appointment' ? `/admin/records/details?type=appointment&id=${id}` : `/admin/records/details?type=item&id=${id}`;
  const label = row.name || row.title || 'this record';

  async function remove() {
    if (!window.confirm(`Delete ${label}?`)) return;
    try {
      await api(`${type === 'item' ? 'shop-items' : `${type}s`}/${id}`, { method: 'DELETE' });
      await onDelete();
    } catch (error) {
      setMessage(apiMessage(error));
    }
  }

  return <ActionCell>
    <LinkButton to={view} small>View</LinkButton>
    <LinkButton to={edit} small>Edit</LinkButton>
    <button type="button" onClick={remove} className="admin-button admin-button--danger admin-button--small">Delete</button>
  </ActionCell>;
}

function usePage(path, searchTerm, setMessage) {
  const resource = usePagedList(path);
  const rows = resource.data;
  const query = String(searchTerm || '').trim().toLocaleLowerCase();
  const visibleRows = query ? rows.filter((record) => JSON.stringify(record).toLocaleLowerCase().includes(query)) : rows;
  const setRows = (render) => visibleRows.map((record) => render(record, resource.reload, setMessage));
  return { ...resource, rows: setRows, searchTerm };
}

export function UsersPage() {
  const { searchTerm, setMessage } = useAdminUi();
  const page = usePage('users', searchTerm, setMessage);
  const rows = page.rows((user, reload) => <tr key={user.id}>
    <td><div className="flex min-w-48 items-center gap-3">{user.profile_pic ? <img className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover" src={storageUrl(user.profile_pic)} alt="" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container/20 text-xs font-semibold text-secondary">{initials(user.name)}</span>}<span className="min-w-0"><span className="block truncate font-medium text-on-surface">{user.name || 'Unnamed user'}</span><span className="mt-0.5 block truncate text-xs text-on-surface-variant">{user.email || ''}</span></span></div></td>
    <td><Badge variant={user.role === 'admin' ? 'accent' : ''}>{user.role ? `${user.role[0].toUpperCase()}${user.role.slice(1)}` : 'Unknown'}</Badge></td>
    <td className="font-label-mono">{user.level ?? '—'}</td><td className="font-label-mono">{new Intl.NumberFormat().format(Number(user.xp ?? 0))}</td><td className="font-label-mono">{new Intl.NumberFormat().format(Number(user.coins ?? 0))}</td>
    <td>{user.plan ? `${user.plan[0].toUpperCase()}${user.plan.slice(1)}` : '—'}</td><Actions type="user" row={user} onDelete={reload} setMessage={setMessage} />
  </tr>);
  return <div className="admin-page"><header className="admin-page-header"><div><p className="admin-eyebrow">People</p><h1 className="admin-page-heading">Users</h1><p className="admin-page-description">Manage account access and learning progress.</p></div><LinkButton to="/admin/users/form" variant="primary"><span className="material-symbols-outlined text-lg">person_add</span>Create user</LinkButton></header>
    <TablePanel title="All accounts" copy="accounts in the workspace" total={page.meta?.total ?? page.data.length} columns={7} headings={['User', 'Role', 'Level', 'XP', 'Coins', 'Plan', 'Actions']} rows={rows} loading={page.loading} error={page.error} empty="No users found. Create the first account to get started." pagination={page.meta} onPage={page.reload} tableClass="min-w-[850px]" />
  </div>;
}

export function ChallengesPage() {
  const { searchTerm, setMessage } = useAdminUi();
  const page = usePage('challenges', searchTerm, setMessage);
  const rows = page.rows((challenge, reload) => {
    const difficultyVariant = challenge.difficulty === 'hard' ? 'danger' : challenge.difficulty === 'easy' ? 'accent' : '';
    const tasks = Array.isArray(challenge.tasks) ? challenge.tasks.length : 0;
    return <tr key={challenge.id}>
      <td><div className="flex min-w-52 items-center gap-3">{challenge.image ? <img src={storageUrl(challenge.image)} alt="" className="h-11 w-14 shrink-0 rounded-lg object-cover" /> : <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-secondary"><span className="material-symbols-outlined">code_blocks</span></span>}<span className="min-w-0"><span className="block max-w-xs truncate font-medium">{challenge.title || 'Untitled challenge'}</span><span className="mt-1 block max-w-sm truncate text-xs text-on-surface-variant">{challenge.description || ''}</span></span></div></td>
      <td><Badge variant={difficultyVariant}>{challenge.difficulty || 'Unknown'}</Badge></td><td><Badge variant={challenge.status === 'published' ? 'accent' : ''}>{challenge.status || 'Unknown'}</Badge></td><td>{challenge.user?.name || 'Unassigned'}</td><td><Badge>{tasks} tasks</Badge></td><Actions type="challenge" row={challenge} onDelete={reload} setMessage={setMessage} />
    </tr>;
  });
  return <div className="admin-page"><header className="admin-page-header"><div><p className="admin-eyebrow">Learning library</p><h1 className="admin-page-heading">Challenges</h1><p className="admin-page-description">Manage challenge content, owners, and tasks.</p></div><LinkButton to="/admin/challenges/form" variant="primary"><span className="material-symbols-outlined text-lg">add</span>Create challenge</LinkButton></header>
    <TablePanel title="Challenge library" copy="challenges available" total={page.meta?.total ?? page.data.length} columns={6} headings={['Challenge', 'Difficulty', 'Visibility', 'Owner', 'Tasks', 'Actions']} rows={rows} loading={page.loading} error={page.error} empty="No challenges yet. Add one to build the learning library." pagination={page.meta} onPage={page.reload} tableClass="min-w-[820px]" />
  </div>;
}

export function AppointmentsPage() {
  const { searchTerm, setMessage } = useAdminUi();
  const page = usePage('appointments', searchTerm, setMessage);
  const rows = page.rows((appointment, reload) => {
    const start = new Date(appointment.start_date);
    const end = new Date(appointment.end_date);
    const duration = Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) ? '—' : `${Math.round((end - start) / 60000)} min`;
    return <tr key={appointment.id}><td><span className="block font-medium">{formatDate(appointment.start_date)}</span><span className="mt-1 block text-xs text-on-surface-variant">{formatDate(appointment.start_date, { hour: '2-digit', minute: '2-digit' })} – {formatDate(appointment.end_date, { hour: '2-digit', minute: '2-digit' })}</span></td><td>{appointment.evaluator?.name || '—'}</td><td>{appointment.user?.name || '—'}</td><td><Badge>{duration}</Badge></td><Actions type="appointment" row={appointment} onDelete={reload} setMessage={setMessage} /></tr>;
  });
  return <div className="admin-page"><header className="admin-page-header"><div><p className="admin-eyebrow">Coaching schedule</p><h1 className="admin-page-heading">Appointments</h1><p className="admin-page-description">Schedule non-overlapping evaluation sessions.</p></div><LinkButton to="/admin/appointments/form" variant="primary"><span className="material-symbols-outlined text-lg">event_available</span>Create appointment</LinkButton></header>
    <TablePanel title="Scheduled sessions" copy="sessions in the schedule" total={page.meta?.total ?? page.data.length} columns={5} headings={['Date and time', 'Evaluator', 'User', 'Duration', 'Actions']} rows={rows} loading={page.loading} error={page.error} empty="No appointments yet. Schedule an evaluation session to get started." pagination={page.meta} onPage={page.reload} tableClass="min-w-[780px]" />
  </div>;
}

export function ShopItemsPage() {
  const { searchTerm, setMessage } = useAdminUi();
  const page = usePage('shop-items', searchTerm, setMessage);
  const rows = page.rows((item, reload) => {
    const active = isTrue(item.is_active);
    return <tr key={item.id}><td><div className="flex min-w-44 items-center gap-3"><img src={storageUrl(item.image)} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" /><span><span className="block font-medium">{item.name || 'Unnamed item'}</span><span className="mt-1 block text-xs text-on-surface-variant">Added {formatDate(item.created_at)}</span></span></div></td><td><Badge>{item.type || 'Unknown'}</Badge></td><td className="font-label-mono">{new Intl.NumberFormat().format(Number(item.price ?? 0))} {String(item.currency || '').toUpperCase()}</td><td><Badge variant={active ? 'accent' : ''}>{active ? 'Available' : 'Hidden'}</Badge></td><Actions type="item" row={item} onDelete={reload} setMessage={setMessage} /></tr>;
  });
  return <div className="admin-page"><header className="admin-page-header"><div><p className="admin-eyebrow">Rewards catalog</p><h1 className="admin-page-heading">Shop items</h1><p className="admin-page-description">Manage the stickers and avatars learners can unlock.</p></div><LinkButton to="/admin/shop-items/form" variant="primary"><span className="material-symbols-outlined text-lg">add</span>Create item</LinkButton></header>
    <TablePanel title="Store catalog" copy="reward items" total={page.meta?.total ?? page.data.length} columns={5} headings={['Item', 'Type', 'Cost', 'Availability', 'Actions']} rows={rows} loading={page.loading} error={page.error} empty="No shop items yet. Add the first reward to the catalog." pagination={page.meta} onPage={page.reload} tableClass="min-w-[780px]" />
  </div>;
}
