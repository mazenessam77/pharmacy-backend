'use client';

import { useEffect } from 'react';
import { useNotificationStore } from '@/store/notificationStore';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { formatDateTime } from '@/lib/helpers';
import { Bell, Check, Trash2 } from 'lucide-react';
import PageHeader from './PageHeader';

const iconBtn =
  'inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40';

/** The notifications inbox, shared by the patient, pharmacy and admin areas. */
export default function NotificationsView() {
  const { notifications, isLoading, fetch, markRead, markAllRead, remove } = useNotificationStore();

  useEffect(() => {
    fetch();
  }, [fetch]);

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Notifications"
        description={unread > 0 ? `${unread} unread` : undefined}
        actions={
          unread > 0 && (
            <Button variant="outline" onClick={markAllRead}>
              <Check className="w-4 h-4" />
              Mark all as read
            </Button>
          )
        }
      />

      {isLoading ? (
        <ListSkeleton count={5} />
      ) : notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="Order updates and messages appear here" />
      ) : (
        <ul className="card divide-y divide-neutral-100 overflow-hidden">
          {notifications.map((notif) => (
            <li
              key={notif._id}
              className={`flex items-start gap-3 ps-4 pe-2 sm:ps-5 sm:pe-3 py-3.5 ${notif.isRead ? '' : 'bg-brand-50/40'}`}
            >
              <span
                className={`mt-1.5 w-2 h-2 shrink-0 rounded-full ${notif.isRead ? 'bg-transparent' : 'bg-brand-600'}`}
                aria-hidden
              />
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${notif.isRead ? 'text-neutral-700' : 'text-neutral-900 font-medium'}`}>
                  {notif.isRead ? null : <span className="sr-only">Unread: </span>}
                  {notif.title}
                </p>
                {notif.body && <p className="text-sm text-neutral-600 mt-0.5 break-words">{notif.body}</p>}
                <p className="text-xs text-neutral-500 mt-1 tabular-nums">{formatDateTime(notif.createdAt)}</p>
              </div>
              <div className="flex shrink-0 -my-1">
                {!notif.isRead && (
                  <button
                    type="button"
                    onClick={() => markRead(notif._id)}
                    className={`${iconBtn} hover:text-neutral-900 hover:bg-neutral-100`}
                    aria-label={`Mark "${notif.title}" as read`}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(notif._id)}
                  className={`${iconBtn} hover:text-red-600 hover:bg-red-50`}
                  aria-label={`Delete "${notif.title}"`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
