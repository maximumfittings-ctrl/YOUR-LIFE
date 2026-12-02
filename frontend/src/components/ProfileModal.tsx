import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Ban,
  Edit3,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppMode,
  BlockRecord,
  Language,
  ProfileComment,
  ProfileLike,
  Review,
  UserPublicProfile,
} from '../types';
import { t } from '../i18n';
import { formatDateTimeIST } from '../utils/format';
import {
  addCommentAction,
  blockUserAction,
  createShareAction,
  deleteCommentAction,
  submitReportAction,
  toggleLikeAction,
  unblockUserAction,
  updateCommentAction,
} from '../services/dataClient';

interface Props {
  lang: Language;
  mode: AppMode;
  currentUser: UserPublicProfile | null;
  targetUser: UserPublicProfile | null;
  likes: ProfileLike[];
  comments: ProfileComment[];
  reviews: Review[];
  blocks: BlockRecord[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
}

export const ProfileModal: React.FC<Props> = ({
  lang,
  mode,
  currentUser,
  targetUser,
  likes,
  comments,
  reviews,
  blocks,
  onClose,
  onRefresh,
  onOpenAuth,
}) => {
  const [commentText, setCommentText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [shareCaption, setShareCaption] = useState('');
  const [showShareBox, setShowShareBox] = useState(false);
  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading Information');
  const [reportDetails, setReportDetails] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  if (!targetUser) return null;

  const isLikedByMe = Boolean(
    currentUser && likes.some((l) => l.targetUserId === targetUser.uid && l.actorId === currentUser.uid)
  );
  const myBlock = currentUser
    ? blocks.find((b) => b.blockerId === currentUser.uid && b.blockedUserId === targetUser.uid)
    : undefined;
  const profileComments = comments.filter((c) => c.targetUserId === targetUser.uid);
  const profileReviews = reviews.filter((r) => r.targetUserId === targetUser.uid);
  const profileLink = `${window.location.origin}/?profile=${targetUser.uid}`;

  const handleLike = async () => {
    if (!currentUser) return onOpenAuth();
    setBusy(true);
    setFeedback(null);
    try {
      await toggleLikeAction(mode, currentUser.uid, targetUser.uid);
      await onRefresh();
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Like failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onOpenAuth();
    if (!commentText.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await addCommentAction(mode, currentUser, targetUser.uid, commentText.trim());
      setCommentText('');
      await onRefresh();
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Comment failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCommentEdit = async (id: string) => {
    if (!currentUser || !editingCommentText.trim()) return;
    setBusy(true);
    try {
      await updateCommentAction(mode, currentUser.uid, id, editingCommentText.trim());
      setEditingCommentId(null);
      await onRefresh();
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Edit failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteComment = async (id: string) => {
    if (!currentUser) return;
    setBusy(true);
    try {
      await deleteCommentAction(mode, currentUser.uid, id);
      await onRefresh();
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Delete failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onOpenAuth();
    setBusy(true);
    setFeedback(null);
    try {
      await createShareAction(
        mode,
        currentUser.uid,
        targetUser,
        shareCaption.trim() || `${targetUser.displayName} (${targetUser.locality})`
      );
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(profileLink).catch(() => {});
      }
      if (navigator.share) {
        await navigator.share({ title: targetUser.displayName, text: shareCaption, url: profileLink }).catch(() => {});
      }
      await onRefresh();
      setShowShareBox(false);
      setShareCaption('');
      setFeedback({
        type: 'ok',
        text: lang === 'hi' ? 'प्रोफ़ाइल लिंक कॉपी और शेयर सहेजा गया।' : 'Profile link copied and in-app share saved.',
      });
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Share failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onOpenAuth();
    if (!reportDetails.trim()) return;
    setBusy(true);
    try {
      await submitReportAction(mode, currentUser.uid, targetUser, reportReason, reportDetails.trim());
      await onRefresh();
      setShowReportBox(false);
      setReportDetails('');
      setFeedback({
        type: 'ok',
        text: lang === 'hi' ? 'निजी रिपोर्ट दर्ज हुई। आप My Activity से इसे बदल या वापस ले सकते हैं।' : 'Private report submitted. Manage or withdraw it in My Activity.',
      });
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Report failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleBlockToggle = async () => {
    if (!currentUser) return onOpenAuth();
    setBusy(true);
    try {
      if (myBlock) {
        await unblockUserAction(mode, currentUser.uid, myBlock.id);
      } else {
        await blockUserAction(mode, currentUser.uid, targetUser, 'Blocked from profile');
      }
      await onRefresh();
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Block action failed' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={targetUser.displayName}
    >
      <div className="bg-[#FAF8F4] w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-[#0D3B2E]/15 max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-[#0D3B2E]/10 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#0F766E] font-medium">
              <span>{targetUser.accountType === 'provider' ? 'Provider Account' : 'User Account'}</span>
              <span aria-hidden="true">·</span>
              <span>{targetUser.marketplaceRoles.join(', ')}</span>
              {targetUser.accountType === 'provider' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    SERVICE: <strong>{targetUser.servicePresence}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    SECURITY: <strong>{targetUser.securityPresence}</strong>
                  </span>
                </>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#0D3B2E]">{targetUser.displayName}</h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                {targetUser.locality}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums font-semibold text-[#0D3B2E]">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {targetUser.behaviourRatingAvg.toFixed(2)} ({targetUser.behaviourRatingCount})
              </span>
              <span className="tabular-nums">{targetUser.likesCount} Likes</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#0D3B2E]/15 bg-white text-[#0D3B2E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <p className="text-sm text-slate-700 bg-white border border-[#0D3B2E]/10 rounded-xl p-3.5">
          {targetUser.bio || (lang === 'hi' ? 'कोई विवरण नहीं।' : 'No bio added yet.')}
        </p>

        {/* Consented Fitness Info (Know Contacts Status) */}
        {targetUser.shareFitnessPublic && targetUser.fitnessSummary && (
          <div className="bg-white border border-[#0D3B2E]/15 rounded-xl p-3.5 text-xs">
            <span className="font-semibold text-[#0F766E]">
              {lang === 'hi' ? 'सहमति से साझा फ़िटनेस जानकारी: ' : 'Consented Fitness Summary: '}
            </span>
            <span className="text-[#0D3B2E]">{targetUser.fitnessSummary}</span>
          </div>
        )}

        {/* Action Buttons: Like, Share, QR, Report, Block */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleLike}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              isLikedByMe
                ? 'bg-[#0D3B2E] text-white border-[#0D3B2E]'
                : 'bg-white border-[#0D3B2E]/20 text-[#0D3B2E]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isLikedByMe ? 'fill-white' : ''}`} />
            {isLikedByMe ? t(lang, 'unlike') : t(lang, 'like')} ({targetUser.likesCount})
          </button>

          <button
            type="button"
            onClick={() => setShowShareBox((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-white text-[#0D3B2E] text-xs font-semibold"
          >
            <Share2 className="w-3.5 h-3.5" />
            {t(lang, 'share')}
          </button>

          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#0F766E]/30 bg-white text-[#0F766E] text-xs font-semibold"
          >
            {lang === 'hi' ? 'प्रोफ़ाइल QR' : 'Profile QR'}
          </button>

          {currentUser?.uid !== targetUser.uid && (
            <>
              <button
                type="button"
                onClick={() => setShowReportBox((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-amber-300 bg-white text-amber-900 text-xs font-semibold"
              >
                <Flag className="w-3.5 h-3.5" />
                {t(lang, 'report')}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleBlockToggle}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold ${
                  myBlock
                    ? 'bg-rose-700 text-white border-rose-700'
                    : 'bg-white border-rose-200 text-rose-700'
                }`}
              >
                <Ban className="w-3.5 h-3.5" />
                {myBlock ? t(lang, 'unblock') : t(lang, 'block')}
              </button>
            </>
          )}
        </div>

        {/* Voluntary QR Connect */}
        {showQr && (
          <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
            <QRCodeSVG value={profileLink} size={112} fgColor="#0D3B2E" bgColor="#FFFFFF" />
            <div className="text-xs space-y-1">
              <p className="font-semibold text-[#0D3B2E]">
                {lang === 'hi' ? 'स्वैच्छिक प्रोफ़ाइल QR / लिंक कनेक्ट' : 'Voluntary Profile QR / Link Connect'}
              </p>
              <p className="text-slate-600 break-all">{profileLink}</p>
            </div>
          </div>
        )}

        {/* Share Box */}
        {showShareBox && (
          <form onSubmit={handleShare} className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 space-y-2.5">
            <label className="block text-xs font-semibold text-[#0D3B2E]">
              {lang === 'hi' ? 'शेयर कैप्शन (बाद में My Activity से संपादित/हटा सकते हैं)' : 'Share Caption (Editable later in My Activity)'}
            </label>
            <input
              type="text"
              value={shareCaption}
              onChange={(e) => setShareCaption(e.target.value)}
              placeholder={`Recommended: ${targetUser.displayName}`}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0D3B2E]/20 bg-[#FAF8F4] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold"
            >
              {lang === 'hi' ? 'लिंक कॉपी और शेयर करें' : 'Copy Link & Save Share'}
            </button>
          </form>
        )}

        {/* Private Report Box */}
        {showReportBox && (
          <form onSubmit={handleReport} className="bg-white border border-amber-300 rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-semibold text-amber-900">
              {lang === 'hi' ? 'निजी रिपोर्ट (केवल आपको और मॉडरेशन को दिखेगी)' : 'Private Report (Visible only to you & moderation)'}
            </p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-amber-200 bg-[#FAF8F4] text-xs"
            >
              <option value="Misleading Information">Misleading Information</option>
              <option value="Unprofessional Behaviour">Unprofessional Behaviour</option>
              <option value="Safety Concern">Safety Concern</option>
              <option value="Fake Pricing / Hidden Charges">Fake Pricing / Hidden Charges</option>
            </select>
            <textarea
              rows={2}
              required
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Describe details..."
              className="w-full px-3 py-1.5 rounded-xl border border-amber-200 bg-[#FAF8F4] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-700 text-white text-xs font-semibold"
            >
              {t(lang, 'submit')}
            </button>
          </form>
        )}

        {/* Behaviour Reviews */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#0D3B2E]">
            {lang === 'hi' ? `व्यवहार रेटिंग एवं समीक्षा (${profileReviews.length})` : `Behaviour Ratings & Feedback (${profileReviews.length})`}
          </h3>
          {profileReviews.length === 0 ? (
            <p className="text-xs text-slate-500">No reviews yet.</p>
          ) : (
            <div className="space-y-2">
              {profileReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#0D3B2E]/10 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <strong className="text-[#0D3B2E]">{rev.authorName}</strong>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-700 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {rev.stars}/5
                    </span>
                  </div>
                  <p className="text-slate-700">{rev.behaviourComment}</p>
                  <p className="text-[11px] text-slate-500">
                    Communication: {rev.communicationNote || '—'} · Punctuality: {rev.punctualityNote || '—'} · Updated {formatDateTimeIST(rev.updatedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comments */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#0D3B2E] flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-[#0F766E]" />
            {lang === 'hi' ? `टिप्पणियाँ (${profileComments.length})` : `Comments (${profileComments.length})`}
          </h3>

          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={lang === 'hi' ? 'अपनी टिप्पणी लिखें...' : 'Write a comment...'}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#0D3B2E]/20 bg-white text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D3B2E] text-white text-xs font-semibold"
            >
              {t(lang, 'comment')}
            </button>
          </form>

          <div className="space-y-2">
            {profileComments.map((c) => (
              <div key={c.id} className="bg-white border border-[#0D3B2E]/10 rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#0D3B2E]">{c.authorName}</strong>
                  <span className="text-[11px] text-slate-500">{formatDateTimeIST(c.updatedAt)}</span>
                </div>
                {editingCommentId === c.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editingCommentText}
                      onChange={(e) => setEditingCommentText(e.target.value)}
                      className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-[#0D3B2E]/20 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveCommentEdit(c.id)}
                      className="min-h-[36px] px-3 rounded-lg bg-[#0F766E] text-white text-xs"
                    >
                      {t(lang, 'save')}
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-700">{c.text}</p>
                )}

                {currentUser?.uid === c.authorId && (
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCommentId(c.id);
                        setEditingCommentText(c.text);
                      }}
                      className="inline-flex items-center gap-1 text-[#0F766E] font-medium hover:underline"
                    >
                      <Edit3 className="w-3 h-3" />
                      {t(lang, 'edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(c.id)}
                      className="inline-flex items-center gap-1 text-rose-700 font-medium hover:underline"
                    >
                      <Trash2 className="w-3 h-3" />
                      {t(lang, 'delete')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
