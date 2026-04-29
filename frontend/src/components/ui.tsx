import React from 'react';
import { IconType } from 'react-icons';
import { useToast } from '../contexts/ToastContext';

export const renderIcon = (Icon: IconType, className?: string) =>
  React.createElement(Icon as React.ComponentType<{ className?: string }>, {
    className,
  });

export const roleLabel = (role?: string) =>
  role ? role.replace('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase()) : 'Guest';

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
  }).format(value || 0);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="page-header">
    <div>
      <p className="page-header__eyebrow">StockWise Operations</p>
      <h1>{title}</h1>
      {subtitle ? <p className="page-header__subtitle">{subtitle}</p> : null}
    </div>
    {action ? <div className="page-header__action">{action}</div> : null}
  </div>
);

export const StatCard: React.FC<{
  title: string;
  value: string;
  tone?: 'neutral' | 'warning' | 'danger' | 'success';
  icon: IconType;
  hint?: string;
}> = ({ title, value, tone = 'neutral', icon: Icon, hint }) => (
  <div className={`stat-card stat-card--${tone}`}>
    <div className="stat-card__icon">
      {renderIcon(Icon)}
    </div>
    <div>
      <p className="stat-card__title">{title}</p>
      <h3>{value}</h3>
      {hint ? <p className="stat-card__hint">{hint}</p> : null}
    </div>
  </div>
);

export const TrendStatCard: React.FC<{
  title: string;
  value: string;
  tone?: 'neutral' | 'warning' | 'danger' | 'success';
  icon: IconType;
  trendLabel: string;
  trendTone?: 'neutral' | 'warning' | 'danger' | 'success' | 'info';
  hint?: string;
}> = ({ title, value, tone = 'neutral', icon: Icon, trendLabel, trendTone = 'info', hint }) => (
  <div className={`stat-card stat-card--${tone} stat-card--trend`}>
    <div className="stat-card__icon">
      {renderIcon(Icon)}
    </div>
    <div>
      <div className="stat-card__meta">
        <p className="stat-card__title">{title}</p>
        <StatusBadge tone={trendTone}>{trendLabel}</StatusBadge>
      </div>
      <h3>{value}</h3>
      {hint ? <p className="stat-card__hint">{hint}</p> : null}
    </div>
  </div>
);

export const StatusBadge: React.FC<{
  tone?: 'neutral' | 'warning' | 'danger' | 'success' | 'info';
  children: React.ReactNode;
}> = ({ tone = 'neutral', children }) => (
  <span className={`status-badge status-badge--${tone}`}>{children}</span>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  icon: IconType;
}> = ({ title, description, icon: Icon }) => (
  <div className="empty-state">
    {renderIcon(Icon)}
    <h3>{title}</h3>
    <p>{description}</p>
  </div>
);

export const LoadingCard: React.FC<{
  lines?: number;
  chart?: boolean;
}> = ({ lines = 3, chart = false }) => (
  <div className="loading-card" aria-hidden="true">
    <div className="loading-shimmer loading-shimmer--title" />
    {chart ? <div className="loading-shimmer loading-shimmer--chart" /> : null}
    {Array.from({ length: lines }).map((_, index) => (
      <div key={index} className="loading-shimmer loading-shimmer--line" />
    ))}
  </div>
);

export const SectionCard: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, action, children }) => (
  <section className="section-card">
    <div className="section-card__header">
      <div>
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const FilterBar: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="filter-bar">{children}</div>
);

export const ConfirmDialog: React.FC<{
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'neutral';
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="dialog-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog-card__body">
          <p className="page-header__eyebrow">Confirm Action</p>
          <h2 id="confirm-dialog-title">{title}</h2>
          <p>{description}</p>
        </div>
        <div className="dialog-card__actions">
          <button className="button button--ghost" type="button" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            className={`button ${tone === 'danger' ? 'button--danger' : ''}`}
            type="button"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const DataTable: React.FC<{
  headers: string[];
  children: React.ReactNode;
}> = ({ headers, children }) => (
  <div className="table-shell">
    <table className="data-table">
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header}>{header}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

export const Pagination: React.FC<{
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  label?: string;
}> = ({ page, pageSize, totalItems, onPageChange, label = 'items' }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  if (totalItems <= pageSize) {
    return null;
  }

  return (
    <div className="pagination">
      <p className="pagination__summary">
        Showing {start}-{end} of {totalItems} {label}
      </p>
      <div className="pagination__actions">
        <button
          className="button button--ghost"
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <span className="pagination__page">
          Page {page} of {totalPages}
        </span>
        <button
          className="button button--ghost"
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export const MessageBanner: React.FC<{
  tone: 'error' | 'success' | 'info';
  children: React.ReactNode;
}> = ({ tone, children }) => {
  const { showToast } = useToast();
  const latestToastRef = React.useRef('');

  const hasInteractiveContent = React.useMemo(() => {
    const isInteractiveElement = (node: React.ReactNode): boolean => {
      if (Array.isArray(node)) {
        return node.some((child) => isInteractiveElement(child));
      }

      if (!React.isValidElement(node)) {
        return false;
      }

      const props = node.props as {
        children?: React.ReactNode;
        onClick?: unknown;
        onChange?: unknown;
        onSubmit?: unknown;
      };

      if (
        typeof props.onClick === 'function' ||
        typeof props.onChange === 'function' ||
        typeof props.onSubmit === 'function'
      ) {
        return true;
      }

      if (typeof node.type === 'string') {
        if (
          [
            'button',
            'a',
            'input',
            'select',
            'textarea',
            'form',
            'summary',
            'details',
            'label',
          ].includes(node.type)
        ) {
          return true;
        }
      }

      return isInteractiveElement(props.children);
    };

    return isInteractiveElement(children);
  }, [children]);

  const toastMessage = React.useMemo(() => {
    const getTextContent = (node: React.ReactNode): string => {
      if (typeof node === 'string' || typeof node === 'number') {
        return String(node);
      }

      if (Array.isArray(node)) {
        return node.map((child) => getTextContent(child)).join(' ').replace(/\s+/g, ' ').trim();
      }

      if (React.isValidElement(node)) {
        return getTextContent((node.props as { children?: React.ReactNode }).children);
      }

      return '';
    };

    return getTextContent(children).trim();
  }, [children]);

  React.useEffect(() => {
    if (tone === 'info' && hasInteractiveContent) {
      return;
    }

    const signature = `${tone}:${toastMessage}`;
    if (!toastMessage || latestToastRef.current === signature) {
      return;
    }

    showToast(tone, toastMessage);
    latestToastRef.current = signature;
  }, [tone, toastMessage, showToast, hasInteractiveContent]);

  if (tone === 'info' && hasInteractiveContent) {
    return <div className={`message-banner message-banner--${tone}`}>{children}</div>;
  }

  return null;
};
