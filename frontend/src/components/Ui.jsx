import { Link } from 'react-router-dom';

export function Page({ children, narrow = false, extraClass = '' }) {
  return <div className={`admin-page${narrow ? ' admin-page--narrow' : ''}${extraClass ? ` ${extraClass}` : ''}`}>{children}</div>;
}

export function PageHeader({ eyebrow, title, description, action, children }) {
  return (
    <header className="admin-page-header">
      <div>
        {eyebrow && <p className="admin-eyebrow">{eyebrow}</p>}
        <h1 className="admin-page-heading">{title}</h1>
        {description && <p className="admin-page-description">{description}</p>}
      </div>
      {action || children}
    </header>
  );
}

export function Panel({ children, className = '', ...props }) {
  return <section className={`admin-panel${className ? ` ${className}` : ''}`} {...props}>{children}</section>;
}

export function Badge({ children, variant = '' }) {
  return <span className={`admin-badge${variant ? ` admin-badge--${variant}` : ''}`}>{children}</span>;
}

export function Button({ children, variant = 'secondary', small = false, className = '', ...props }) {
  return <button className={`admin-button admin-button--${variant}${small ? ' admin-button--small' : ''}${className ? ` ${className}` : ''}`} {...props}>{children}</button>;
}

export function LinkButton({ children, href, to, variant = 'secondary', small = false, className = '', ...props }) {
  return <Link className={`admin-link-button admin-link-button--${variant}${small ? ' admin-link-button--small' : ''}${className ? ` ${className}` : ''}`} to={to || href} {...props}>{children}</Link>;
}

export function Icon({ children, className = '' }) {
  return <span className={`material-symbols-outlined${className ? ` ${className}` : ''}`} aria-hidden="true">{children}</span>;
}

export function FormError({ children }) {
  if (!children) return null;
  return <p className="form-error" data-form-error role="alert">{children}</p>;
}

export function LoadingCell({ children, columns, className = 'admin-empty' }) {
  return <tr><td colSpan={columns} className={className}>{children}</td></tr>;
}

export function Pagination({ page, lastPage, onPage }) {
  if (lastPage <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4" aria-label="Pagination">
      <Button small disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="text-sm text-on-surface-variant">Page {page} of {lastPage}</span>
      <Button small disabled={page >= lastPage} onClick={() => onPage(page + 1)}>Next</Button>
    </nav>
  );
}

export function DataTable({ columns, headings, rows, loading, error, empty, pagination, onPage, tableClass = '' }) {
  return (
    <>
      <div className="admin-table-scroll">
        <table className={`admin-table${tableClass ? ` ${tableClass}` : ''}`}>
          <thead><tr>{headings.map((heading) => <th key={heading}>{heading}</th>)}</tr></thead>
          <tbody>
            {loading ? <LoadingCell columns={columns}>Loading…</LoadingCell>
              : error ? <LoadingCell columns={columns}>{error}</LoadingCell>
                : rows.length ? rows : <LoadingCell columns={columns}>{empty}</LoadingCell>}
          </tbody>
        </table>
      </div>
      {pagination && <Pagination page={pagination.current_page || 1} lastPage={pagination.last_page || 1} onPage={onPage} />}
    </>
  );
}

export function TablePanel({ title, copy, total, columns, headings, rows, loading, error, empty, pagination, onPage, tableClass = '' }) {
  return (
    <Panel>
      <div className="admin-panel-header">
        <div>
          {title && <h2 className="admin-panel-title">{title}</h2>}
          {copy && <p className="admin-panel-copy">{total !== undefined && <><span>{loading ? 'Loading…' : new Intl.NumberFormat().format(Number(total ?? 0))}</span> </>}{copy}</p>}
        </div>
      </div>
      <DataTable columns={columns} headings={headings} rows={rows} loading={loading} error={error} empty={empty} pagination={pagination} onPage={onPage} tableClass={tableClass} />
    </Panel>
  );
}

export function FormField({ label, children, help, wide = false, className = '' }) {
  return (
    <label className={`admin-form-field${wide ? ' admin-form-field--wide' : ''}${className ? ` ${className}` : ''}`}>
      <span className="admin-form-label">{label}</span>
      {children}
      {help && <span className="form-help">{help}</span>}
    </label>
  );
}

export function ActionCell({ children }) {
  return <td><div className="admin-actions">{children}</div></td>;
}

