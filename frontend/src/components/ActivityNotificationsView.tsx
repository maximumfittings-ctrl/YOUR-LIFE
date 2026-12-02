import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Bell, Check, Edit3, Shield, Star, Trash2, UserCheck } from 'lucide-react';
import type {
  AppMode,
  AppNotification,
  BlockRecord,
  Booking,
  Language,
  PresenceStatus,
  ProfileComment,
  ProfileLike,
  ProfileShare,
  ReportRecord,
  Review,
  UserPublicProfile,
} from '../types';
import { t } from '../i18n';
import { formatDateTimeIST, formatINR } from '../utils/format';
import {
  deleteCommentAction,
  deleteShareAction,
  markNotificationReadAction,
  toggleLikeAction,
  unblockUserAction,
  updateCommentAction,
  updatePresenceAction,
  updateReportAction,
  updateShareAction,
  upsertReviewAction,
} from '../services/dataClient';

interface ActivityProps {
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  users: UserPublicProfile[];
  bookings: Booking[];
  reviews: Review[];
  likes: ProfileLike[];
  comments: ProfileComment[];
  shares: ProfileShare[];
  reports: ReportRecord[];
  blocks: BlockRecord[];
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
  onOpenProfile: (user: UserPublicProfile) => void;
}

export const ActivityView: React.FC<ActivityProps> = ({
  lang,
  mode,
  currentUser,
  users,
  bookings,
  reviews,
  likes,
  comments,
  shares,
  reports,
  blocks,
  onRefresh,
  onOpenAuth,
  onOpenProfile,
}) => {
  const [tab, setTab] = useState<'ratings' | 'likes' | 'comments' | 'shares' | 'reports' | 'blocks'>('ratings');
  const [editingReviewBookingId, setEditingReviewBookingId] = useState<string | null>(null);
  const [stars, setStars] = useState(4);
  const [comment, setComment] = useState('');
  const [commNote, setCommNote] = useState('');
  const [punctNote, setPunctNote] = useState('');

  const [editCommentId, setEditCommentId] = useState<string | null>(null);
  const [editCommentVal, setEditCommentVal] = useState('');
  const [editShareId, setEditShareId] = useState<string | null>(null);
  const [editShareVal, setEditShareVal] = useState('');
  const [editReportId, setEditReportId] = useState<string | null>(null);
  const [editReportDetails, setEditReportDetails] = useState('');

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <section className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#0D3B2E]">{t(lang, 'wsActivity')}</h2>
        <p className="text-sm text-slate-600">
          {lang === 'hi' ? 'अपनी रेटिंग, पसंद, टिप्पणियाँ, रिपोर्ट और ब्लॉक सूची देखने के लिए लॉगिन करें।' : 'Sign in to manage your ratings, likes, comments, shares, reports, and blocked accounts.'}
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium"
        >
          {t(lang, 'signIn')}
        </button>
      </section>
    );
  }

  const userMap = new Map(users.map((u) => [u.uid, u]));
  const completedBookings = bookings.filter((b) => b.status === 'completed' || b.status === 'accepted');
  const myLikes = likes.filter((l) => l.actorId === currentUser.uid);
  const myComments = comments.filter((c) => c.authorId === currentUser.uid);
  const myShares = shares.filter((s) => s.authorId === currentUser.uid);
  const myReports = reports.filter((r) => r.reporterId === currentUser.uid);
  const myBlocks = blocks.filter((b) => b.blockerId === currentUser.uid);

  const handleSaveReview = async (e: React.FormEvent, booking: Booking) => {
    e.preventDefault();
    const targetId = booking.authorId === currentUser.uid ? booking.counterpartyId : booking.authorId;
    const targetName = booking.authorId === currentUser.uid ? booking.counterpartyName : booking.authorName;
    setBusy(true);
    setMsg(null);
    try {
      await upsertReviewAction(
        mode,
        currentUser,
        booking,
        targetId,
        targetName,
        stars,
        comment.trim(),
        commNote.trim(),
        punctNote.trim()
      );
      await onRefresh();
      setEditingReviewBookingId(null);
      setMsg(
        lang === 'hi'
          ? `व्यवहार रेटिंग (${stars}★) सहेजी गई और प्रोफ़ाइल औसत अपडेट हुआ।`
          : `Behaviour rating (${stars}★) saved and profile average recalculated.`
      );
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <p className="text-xs font-medium text-[#0F766E]">{currentUser.displayName}</p>
        <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">{t(lang, 'wsActivity')}</h2>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {msg}
        </div>
      )}

      {/* Activity Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#0D3B2E]/15 rounded-xl">
        {(
          [
            ['ratings', lang === 'hi' ? 'रेटिंग व फ़ीडबैक' : 'Ratings & Feedback'],
            ['likes', lang === 'hi' ? 'पसंद' : 'Likes'],
            ['comments', lang === 'hi' ? 'टिप्पणियाँ' : 'Comments'],
            ['shares', lang === 'hi' ? 'शेयर' : 'Shares'],
            ['reports', lang === 'hi' ? 'रिपोर्ट' : 'Reports'],
            ['blocks', lang === 'hi' ? 'ब्लॉक खाते' : 'Blocked Accounts'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              tab === k ? 'bg-[#0D3B2E] text-white' : 'text-[#2C4A3E] hover:bg-[#FAF8F4]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Ratings & Feedback */}
      {tab === 'ratings' && (
        <div className="space-y-3">
          {completedBookings.length === 0 ? (
            <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 text-sm text-slate-600">
              {lang === 'hi'
                ? 'पूर्ण बुकिंग होने पर आप यहाँ 1–5 स्टार व्यवहार रेटिंग दे व संपादित कर सकते हैं।'
                : 'Completed bookings appear here so both participants can give and edit 1–5 star behaviour ratings.'}
            </div>
          ) : (
            completedBookings.map((bk) => {
              const targetId = bk.authorId === currentUser.uid ? bk.counterpartyId : bk.authorId;
              const targetName = bk.authorId === currentUser.uid ? bk.counterpartyName : bk.authorName;
              const myReview = reviews.find((r) => r.bookingId === bk.id && r.authorId === currentUser.uid);
              const targetUser = userMap.get(targetId);

              return (
                <div key={bk.id} className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#0F766E] font-medium">
                        {bk.status} · {formatINR(bk.agreedPrice)}
                      </p>
                      <h3 className="text-base font-bold text-[#0D3B2E]">{bk.title}</h3>
                      <p className="text-xs text-slate-600">
                        Counterparty: <strong>{targetName}</strong>{' '}
                        {targetUser && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile(targetUser)}
                            className="text-[#0F766E] font-semibold hover:underline ml-1"
                          >
                            ({targetUser.behaviourRatingAvg.toFixed(2)}★ avg)
                          </button>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingReviewBookingId(editingReviewBookingId === bk.id ? null : bk.id);
                        setStars(myReview?.stars ?? 5);
                        setComment(myReview?.behaviourComment ?? '');
                        setCommNote(myReview?.communicationNote ?? '');
                        setPunctNote(myReview?.punctualityNote ?? '');
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold"
                    >
                      {myReview
                        ? lang === 'hi'
                          ? 'रेटिंग संपादित करें'
                          : 'Edit Rating & Feedback'
                        : lang === 'hi'
                        ? 'रेटिंग दें'
                        : 'Rate Behaviour'}
                    </button>
                  </div>

                  {myReview && (
                    <div className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3 text-xs space-y-1">
                      <div className="flex items-center gap-1 font-bold text-amber-700">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span>{myReview.stars} / 5 Stars</span>
                      </div>
                      <p className="text-slate-700">{myReview.behaviourComment}</p>
                      <p className="text-[11px] text-slate-500">
                        Communication: {myReview.communicationNote || '—'} · Punctuality: {myReview.punctualityNote || '—'}
                      </p>
                    </div>
                  )}

                  {editingReviewBookingId === bk.id && (
                    <form onSubmit={(e) => handleSaveReview(e, bk)} className="bg-[#FAF8F4] border border-[#0D3B2E]/20 rounded-xl p-4 space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">
                          Behaviour Rating (1–5 Stars)
                        </label>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setStars(n)}
                              className={`min-h-[40px] min-w-[44px] rounded-lg border text-xs font-bold ${
                                stars === n
                                  ? 'bg-[#0D3B2E] text-white border-[#0D3B2E]'
                                  : 'bg-white border-[#0D3B2E]/20 text-[#0D3B2E]'
                              }`}
                            >
                              {n}★
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Behaviour Feedback</label>
                        <textarea
                          rows={2}
                          required
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={commNote}
                          onChange={(e) => setCommNote(e.target.value)}
                          placeholder="Communication note"
                          className="min-h-[38px] px-3 py-1 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={punctNote}
                          onChange={(e) => setPunctNote(e.target.value)}
                          placeholder="Punctuality note"
                          className="min-h-[38px] px-3 py-1 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
                      >
                        {t(lang, 'save')}
                      </button>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Likes */}
      {tab === 'likes' && (
        <div className="space-y-2">
          {myLikes.length === 0 ? (
            <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 text-sm text-slate-600">{t(lang, 'empty')}</div>
          ) : (
            myLikes.map((l) => {
              const u = userMap.get(l.targetUserId);
              return (
                <div key={l.id} className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3.5 flex items-center justify-between">
                  <div className="text-xs">
                    <strong className="text-sm text-[#0D3B2E]">{u?.displayName || l.targetUserId}</strong>
                    <div className="text-slate-500">{formatDateTimeIST(l.createdAt)}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await toggleLikeAction(mode, currentUser.uid, l.targetUserId);
                      await onRefresh();
                      setBusy(false);
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-[#0D3B2E]/20 text-xs font-medium"
                  >
                    {t(lang, 'unlike')}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Comments */}
      {tab === 'comments' && (
        <div className="space-y-2">
          {myComments.length === 0 ? (
            <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 text-sm text-slate-600">{t(lang, 'empty')}</div>
          ) : (
            myComments.map((c) => {
              const u = userMap.get(c.targetUserId);
              return (
                <div key={c.id} className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3.5 text-xs space-y-2">
                  <div className="flex justify-between">
                    <strong>On: {u?.displayName || c.targetUserId}</strong>
                    <span className="text-slate-500">{formatDateTimeIST(c.updatedAt)}</span>
                  </div>
                  {editCommentId === c.id ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editCommentVal}
                        onChange={(e) => setEditCommentVal(e.target.value)}
                        className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-[#0D3B2E]/20"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await updateCommentAction(mode, currentUser.uid, c.id, editCommentVal);
                          setEditCommentId(null);
                          await onRefresh();
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-[#0F766E] text-white"
                      >
                        {t(lang, 'save')}
                      </button>
                    </div>
                  ) : (
                    <p className="text-slate-700">{c.text}</p>
                  )}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditCommentId(c.id);
                        setEditCommentVal(c.text);
                      }}
                      className="inline-flex items-center gap-1 text-[#0F766E] font-medium"
                    >
                      <Edit3 className="w-3 h-3" /> {t(lang, 'edit')}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCommentAction(mode, currentUser.uid, c.id);
                        await onRefresh();
                      }}
                      className="inline-flex items-center gap-1 text-rose-700 font-medium"
                    >
                      <Trash2 className="w-3 h-3" /> {t(lang, 'delete')}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Shares */}
      {tab === 'shares' && (
        <div className="space-y-2">
          {myShares.length === 0 ? (
            <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 text-sm text-slate-600">{t(lang, 'empty')}</div>
          ) : (
            myShares.map((s) => (
              <div key={s.id} className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3.5 text-xs space-y-2">
                <div className="flex justify-between">
                  <strong>{s.targetUserName}</strong>
                  <span className="text-slate-500">{formatDateTimeIST(s.updatedAt)}</span>
                </div>
                {editShareId === s.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editShareVal}
                      onChange={(e) => setEditShareVal(e.target.value)}
                      className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-[#0D3B2E]/20"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await updateShareAction(mode, currentUser.uid, s.id, editShareVal);
                        setEditShareId(null);
                        await onRefresh();
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-[#0F766E] text-white"
                    >
                      {t(lang, 'save')}
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-700">{s.caption}</p>
                )}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditShareId(s.id);
                      setEditShareVal(s.caption);
                    }}
                    className="inline-flex items-center gap-1 text-[#0F766E] font-medium"
                  >
                    <Edit3 className="w-3 h-3" /> {t(lang, 'edit')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteShareAction(mode, currentUser.uid, s.id);
                      await onRefresh();
                    }}
                    className="inline-flex items-center gap-1 text-rose-700 font-medium"
                  >
                    <Trash2 className="w-3 h-3" /> {t(lang, 'delete')}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Reports */}
      {tab === 'reports' && (
        <div className="space-y-2">
          {myReports.length === 0 ? (
            <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 text-sm text-slate-600">{t(lang, 'empty')}</div>
          ) : (
            myReports.map((r) => (
              <div key={r.id} className="bg-white border border-[#0D3B2E]/15 rounded-xl p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>
                    {r.targetUserName} · {r.reason}
                  </strong>
                  <span className="font-semibold text-[#0F766E]">Status: {r.status}</span>
                </div>
                {editReportId === r.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editReportDetails}
                      onChange={(e) => setEditReportDetails(e.target.value)}
                      className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-[#0D3B2E]/20"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await updateReportAction(mode, currentUser.uid, r.id, { details: editReportDetails });
                        setEditReportId(null);
                        await onRefresh();
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-[#0F766E] text-white"
                    >
                      {t(lang, 'save')}
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-700">{r.details}</p>
                )}
                {r.status === 'pending' && (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditReportId(r.id);
                        setEditReportDetails(r.details);
                      }}
                      className="text-[#0F766E] font-medium hover:underline"
                    >
                      {t(lang, 'edit')}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateReportAction(mode, currentUser.uid, r.id, { status: 'withdrawn' });
                        await onRefresh();
                      }}
                      className="text-rose-700 font-medium hover:underline"
                    >
                      {t(lang, 'withdraw')}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Blocked Accounts */}
      {tab === 'blocks' && (
        <div className="space-y-2">
          {myBlocks.length === 0 ? (
            <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-6 text-sm text-slate-600">{t(lang, 'empty')}</div>
          ) : (
            myBlocks.map((b) => (
              <div key={b.id} className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3.5 flex items-center justify-between text-xs">
                <div>
                  <strong className="text-sm text-[#0D3B2E]">{b.blockedUserName}</strong>
                  <div className="text-slate-500">
                    {b.reason} · {formatDateTimeIST(b.createdAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await unblockUserAction(mode, currentUser.uid, b.id);
                    await onRefresh();
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#0D3B2E]/20 text-[#0D3B2E] font-semibold"
                >
                  {t(lang, 'unblock')}
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
};

export const NotificationsView: React.FC<{
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  notifications: AppNotification[];
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
}> = ({ lang, mode, currentUser, notifications, onRefresh, onOpenAuth }) => {
  if (!currentUser) {
    return (
      <section className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-8 text-center space-y-4">
        <Bell className="w-8 h-8 text-[#0F766E] mx-auto" />
        <h2 className="text-xl font-bold text-[#0D3B2E]">{t(lang, 'wsNotifications')}</h2>
        <button type="button" onClick={onOpenAuth} className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium">
          {t(lang, 'signIn')}
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">{t(lang, 'wsNotifications')}</h2>
      {notifications.length === 0 ? (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-8 text-center text-sm text-slate-600">{t(lang, 'empty')}</div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                n.read ? 'bg-white border-[#0D3B2E]/15' : 'bg-[#FAF8F4] border-[#0F766E]'
              }`}
            >
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#0D3B2E]">{lang === 'hi' ? n.titleHi || n.title : n.title}</h3>
                <p className="text-xs text-slate-700">{lang === 'hi' ? n.messageHi || n.message : n.message}</p>
                <p className="text-[11px] text-slate-500 tabular-nums">{formatDateTimeIST(n.createdAt)}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={async () => {
                    await markNotificationReadAction(mode, currentUser.uid, n.id);
                    await onRefresh();
                  }}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1 rounded-xl bg-[#0D3B2E] text-white text-xs font-medium shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'पठित' : 'Mark Read'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export const MyProfileView: React.FC<{
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
}> = ({ lang, mode, currentUser, onRefresh, onOpenAuth }) => {
  const [locality, setLocality] = useState(currentUser?.locality || 'Naigaon East');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [fitnessSummary, setFitnessSummary] = useState(currentUser?.fitnessSummary || '');
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <section className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-8 text-center space-y-4">
        <UserCheck className="w-8 h-8 text-[#0F766E] mx-auto" />
        <h2 className="text-xl font-bold text-[#0D3B2E]">{t(lang, 'wsProfile')}</h2>
        <button type="button" onClick={onOpenAuth} className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D3B2E] text-white text-sm font-medium">
          {t(lang, 'signIn')}
        </button>
      </section>
    );
  }

  const profileUrl = `${window.location.origin}/?profile=${currentUser.uid}`;

  const togglePresence = async (field: 'servicePresence' | 'securityPresence', val: PresenceStatus) => {
    setBusy(true);
    await updatePresenceAction(mode, currentUser.uid, { [field]: val });
    await onRefresh();
    setBusy(false);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {currentUser.accountType === 'provider' ? 'Provider Account' : 'User Account'} · {currentUser.marketplaceRoles.join(', ')}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E]">{currentUser.displayName}</h2>
        </div>
        <button
          type="button"
          onClick={onOpenAuth}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs font-semibold text-[#0D3B2E]"
        >
          {t(lang, 'switchAccount')}
        </button>
      </div>

      {savedMsg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{savedMsg}</div>}

      {/* Independent Provider Present / Absent Controls */}
      {currentUser.accountType === 'provider' && (
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#0F766E]" />
            <h3 className="text-base font-bold text-[#0D3B2E]">
              {lang === 'hi' ? 'SERVICE और SECURITY स्वतंत्र उपस्थिति नियंत्रण' : 'Independent SERVICE & SECURITY Presence Controls'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3.5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#0D3B2E]">{t(lang, 'servicePresenceLabel')}</div>
                <div className="text-xs text-slate-600">{currentUser.servicePresence === 'present' ? t(lang, 'present') : t(lang, 'absent')}</div>
              </div>
              <div className="flex gap-1 p-1 bg-white rounded-lg border border-[#0D3B2E]/15">
                {(['present', 'absent'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busy}
                    onClick={() => togglePresence('servicePresence', st)}
                    className={`min-h-[36px] px-3 rounded-md text-xs font-semibold ${
                      currentUser.servicePresence === st ? 'bg-[#0D3B2E] text-white' : 'text-slate-600'
                    }`}
                  >
                    {st === 'present' ? 'Present' : 'Absent'}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#FAF8F4] border border-[#0D3B2E]/10 rounded-xl p-3.5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#0D3B2E]">{t(lang, 'securityPresenceLabel')}</div>
                <div className="text-xs text-slate-600">{currentUser.securityPresence === 'present' ? t(lang, 'present') : t(lang, 'absent')}</div>
              </div>
              <div className="flex gap-1 p-1 bg-white rounded-lg border border-[#0D3B2E]/15">
                {(['present', 'absent'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busy}
                    onClick={() => togglePresence('securityPresence', st)}
                    className={`min-h-[36px] px-3 rounded-md text-xs font-semibold ${
                      currentUser.securityPresence === st ? 'bg-[#0F766E] text-white' : 'text-slate-600'
                    }`}
                  >
                    {st === 'present' ? 'Present' : 'Absent'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Settings & Opt-in Controls */}
      <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Locality</label>
            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Consented Fitness Note</label>
            <input
              type="text"
              value={fitnessSummary}
              onChange={(e) => setFitnessSummary(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#0D3B2E] mb-1">Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-[#0D3B2E]">
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={currentUser.nearbyOptIn}
              onChange={async (e) => {
                await updatePresenceAction(mode, currentUser.uid, { nearbyOptIn: e.target.checked });
                await onRefresh();
              }}
            />
            {lang === 'hi' ? 'Nearby Discovery में मेरी प्रोफ़ाइल दिखाएँ' : 'Opt-in to Nearby Discovery'}
          </label>
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={currentUser.shareFitnessPublic}
              onChange={async (e) => {
                await updatePresenceAction(mode, currentUser.uid, { shareFitnessPublic: e.target.checked });
                await onRefresh();
              }}
            />
            {lang === 'hi' ? 'Know Contacts में फ़िटनेस जानकारी साझा करें' : 'Share fitness info in Know Contacts Status'}
          </label>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await updatePresenceAction(mode, currentUser.uid, { locality, bio, fitnessSummary });
            await onRefresh();
            setBusy(false);
            setSavedMsg(lang === 'hi' ? 'प्रोफ़ाइल सहेजी गई।' : 'Profile updated.');
          }}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
        >
          {t(lang, 'save')}
        </button>
      </div>

      {/* Voluntary QR Code */}
      <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-4">
        <QRCodeSVG value={profileUrl} size={116} fgColor="#0D3B2E" bgColor="#FFFFFF" />
        <div className="space-y-1 text-xs">
          <h3 className="text-sm font-bold text-[#0D3B2E]">
            {lang === 'hi' ? 'मेरा स्वैच्छिक कनेक्ट QR कोड' : 'My Voluntary Connect QR Code'}
          </h3>
          <p className="text-slate-600 break-all">{profileUrl}</p>
        </div>
      </div>
    </section>
  );
};
