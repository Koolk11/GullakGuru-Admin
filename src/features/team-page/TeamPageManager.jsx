import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, Textarea } from '../../components/ui';
import { teamPageData } from '../../data';
import {
  createAdminTeamMember,
  deleteAdminTeamMember,
  fetchAdminTeamPageDraft,
  fetchAdminTeamMembers,
  publishAdminTeamPage,
  saveAdminTeamPageDraft,
  updateAdminTeamMember
} from '../../services/teamPageApi';

const initialMemberForm = {
  name: '',
  role: '',
  bio: '',
  order: '',
  imageFile: null
};

const formatPublishedDate = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return 'Not published yet';

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = String(parsed.getFullYear());
  return `${day}-${month}-${year}`;
};

const validateForm = ({ form, isEdit }) => {
  const fieldErrors = {};
  const name = String(form.name || '').trim();
  const role = String(form.role || '').trim();
  const bio = String(form.bio || '').trim();
  const orderValue = String(form.order || '').trim();
  const order = Number(orderValue);

  if (!name) fieldErrors.name = 'Name is required.';
  else if (name.length < 2 || name.length > 60) fieldErrors.name = 'Name should be 2-60 characters.';

  if (!role) fieldErrors.role = 'Role is required.';
  else if (role.length < 2 || role.length > 80) fieldErrors.role = 'Role should be 2-80 characters.';

  if (!bio) fieldErrors.bio = 'Description is required.';
  else if (bio.length < 10 || bio.length > 500) fieldErrors.bio = 'Description should be 10-500 characters.';

  if (!/^\d+$/.test(orderValue) || !Number.isInteger(order) || order < 1 || order > 999) {
    fieldErrors.order = 'Display order must be a whole number between 1 and 999.';
  }

  if (!isEdit && !form.imageFile) {
    fieldErrors.image = 'Please upload a member photo.';
  }

  return fieldErrors;
};

function TeamPageManager() {
  const [heroTitle, setHeroTitle] = useState(teamPageData.heroTitle);
  const [heroDescription, setHeroDescription] = useState(teamPageData.heroDescription);
  const [publishedAt, setPublishedAt] = useState(teamPageData.publishedAt);
  const [members, setMembers] = useState([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(true);

  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState(initialMemberForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmittingMember, setIsSubmittingMember] = useState(false);
  const [isDeletingMember, setIsDeletingMember] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [heroFieldErrors, setHeroFieldErrors] = useState({});
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const sortedMembers = useMemo(
    () => [...members].sort((a, b) => Number(a.order) - Number(b.order)),
    [members]
  );

  const teamSummary = useMemo(
    () => ({
      total: members.length,
      lastPublished: formatPublishedDate(publishedAt)
    }),
    [members.length, publishedAt]
  );

  useEffect(() => {
    let isCancelled = false;

    const loadPage = async () => {
      setIsLoadingMembers(true);
      try {
        const [membersResult, pageResult] = await Promise.all([fetchAdminTeamMembers(), fetchAdminTeamPageDraft()]);
        if (isCancelled) return;
        setMembers(membersResult.items || []);
        if (pageResult.page) {
          setHeroTitle(pageResult.page.heroTitle || '');
          setHeroDescription(pageResult.page.heroDescription || '');
          setPublishedAt(pageResult.page.publishedAt || '');
        }
      } catch (error) {
        if (isCancelled) return;
        toast.error(error.message || 'Unable to load team page data.', { id: 'team-page-load-error' });
      } finally {
        if (!isCancelled) setIsLoadingMembers(false);
      }
    };

    loadPage();
    return () => {
      isCancelled = true;
    };
  }, []);

  const closeMemberModal = () => {
    if (isSubmittingMember) return;
    setIsMemberModalOpen(false);
    setEditingMember(null);
    setForm(initialMemberForm);
    setFieldErrors({});
  };

  const openAddModal = () => {
    setEditingMember(null);
    setFieldErrors({});
    setForm(initialMemberForm);
    setIsMemberModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setFieldErrors({});
    setForm({
      name: member.name,
      role: member.role,
      bio: member.bio,
      order: String(member.order || ''),
      imageFile: null
    });
    setIsMemberModalOpen(true);
  };

  const saveMember = async (event) => {
    event.preventDefault();

    const nextFieldErrors = validateForm({
      form,
      isEdit: Boolean(editingMember)
    });
    if (Object.keys(nextFieldErrors).length) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setIsSubmittingMember(true);
    setFieldErrors({});

    try {
      if (editingMember) {
        const result = await updateAdminTeamMember({
          memberId: editingMember.id,
          name: form.name,
          role: form.role,
          bio: form.bio,
          order: form.order,
          imageFile: form.imageFile
        });

        setMembers((prev) => prev.map((member) => (member.id === editingMember.id ? result.item : member)));
        toast.success(result.message || 'Team member updated successfully.');
      } else {
        const result = await createAdminTeamMember({
          name: form.name,
          role: form.role,
          bio: form.bio,
          order: form.order,
          imageFile: form.imageFile
        });

        setMembers((prev) => [...prev, result.item]);
        toast.success(result.message || 'Team member added successfully.');
      }

      closeMemberModal();
    } catch (error) {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        setFieldErrors(error.fieldErrors);
      }
      toast.error(error.message || 'Unable to save team member.');
    } finally {
      setIsSubmittingMember(false);
    }
  };

  const updateFormField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev?.[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const updateHeroField = (field, value) => {
    if (field === 'heroTitle') setHeroTitle(value);
    if (field === 'heroDescription') setHeroDescription(value);
    setHeroFieldErrors((prev) => {
      if (!prev?.[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleOrderChange = (value) => {
    const digitsOnly = String(value || '').replace(/\D/g, '');
    updateFormField('order', digitsOnly);
  };

  const confirmDelete = async () => {
    if (!memberToDelete?.id) return;

    setIsDeletingMember(true);
    try {
      const result = await deleteAdminTeamMember({ memberId: memberToDelete.id });
      setMembers((prev) => prev.filter((member) => member.id !== memberToDelete.id));
      setMemberToDelete(null);
      toast.success(result.message || 'Team member deleted successfully.');
    } catch (error) {
      toast.error(error.message || 'Unable to delete team member.');
    } finally {
      setIsDeletingMember(false);
    }
  };

  const savePageContent = async () => {
    setIsSavingDraft(true);
    setHeroFieldErrors({});
    try {
      const result = await saveAdminTeamPageDraft({
        heroTitle,
        heroDescription
      });
      if (result.page) {
        setHeroTitle(result.page.heroTitle || '');
        setHeroDescription(result.page.heroDescription || '');
      }
      toast.success(result.message || 'Team page draft saved.');
    } catch (error) {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        setHeroFieldErrors(error.fieldErrors);
      }
      toast.error(error.message || 'Unable to save team page draft.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const publishTeamPage = async () => {
    setIsPublishing(true);
    try {
      const result = await publishAdminTeamPage();
      setPublishedAt(result.publishedAt || '');
      setStatusMessage(result.message || 'Team page published successfully.');
      toast.success(result.message || 'Team page published successfully.');
    } catch (error) {
      toast.error(error.message || 'Unable to publish team page.');
    } finally {
      setIsPublishing(false);
    }
  };

  if (isLoadingMembers) {
    return <PageLoader label="Loading team members" />;
  }

  return (
    <div>
      <PageHeader
        title="Team Page Management"
        subtitle="Edit static Team page content, member photos, and bios from one modern editor."
        actionLabel="Add Team Member"
        onAction={openAddModal}
        rightSlot={
          <Button type="button" variant="outline" className="w-40" onClick={publishTeamPage} disabled={isPublishing}>
            {isPublishing ? 'Publishing...' : 'Publish Team Page'}
          </Button>
        }
      />

      {statusMessage && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {statusMessage}
        </div>
      )}

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-brand-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Team Members</p>
          <p className="mt-2 text-3xl font-extrabold text-ink-900">{teamSummary.total}</p>
        </Card>
        <Card className="bg-gradient-to-br from-sky-50 to-white md:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Last Published</p>
          <p className="mt-2 text-lg font-bold text-sky-700">{teamSummary.lastPublished}</p>
        </Card>
      </div>

      <Card
        title="Team Page Hero Section"
        subtitle="This appears at the top of the student-facing Team page."
        className="mb-5"
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Hero title</label>
            <Input
              value={heroTitle}
              onChange={(event) => updateHeroField('heroTitle', event.target.value)}
              placeholder="Enter team page hero title"
            />
            {heroFieldErrors.heroTitle ? <p className="mt-1 text-xs font-medium text-red-600">{heroFieldErrors.heroTitle}</p> : null}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Hero description</label>
            <Textarea
              rows={3}
              value={heroDescription}
              onChange={(event) => updateHeroField('heroDescription', event.target.value)}
              placeholder="Write a short intro for the team page hero section"
            />
            {heroFieldErrors.heroDescription ? (
              <p className="mt-1 text-xs font-medium text-red-600">{heroFieldErrors.heroDescription}</p>
            ) : null}
          </div>
          <div className="flex justify-end">
            <Button type="button" className="w-32" onClick={savePageContent} disabled={isSavingDraft}>
              {isSavingDraft ? 'Saving...' : 'Save Draft'}
            </Button>
          </div>
        </div>
      </Card>

      {!sortedMembers.length ? (
        <EmptyState
          title="No team members yet"
          description="Add members with photos and descriptions to build a complete Team page."
          actionLabel="Add Team Member"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedMembers.map((member) => (
            <Card
              key={member.id}
              className="overflow-hidden p-0"
              action={
                <div className="inline-flex items-center gap-2 p-4">
                  <button
                    type="button"
                    onClick={() => openEditModal(member)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
                    title="Edit member"
                    aria-label={`Edit ${member.name}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M3 17.25V21h3.75l11-11-3.75-3.75-11 11zM20.71 7.04a1 1 0 0 0 0-1.41L18.37 3.29a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemberToDelete(member)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                    title="Delete member"
                    aria-label={`Delete ${member.name}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-2 6h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9z" />
                    </svg>
                  </button>
                </div>
              }
            >
              <div className="h-56 w-full overflow-hidden bg-slate-100">
                <img
                  src={member.photoUrl || '/placeholder-avatar.png'}
                  alt={member.name}
                  className="h-full w-full object-contain object-top p-2"
                />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-ink-900">{member.name}</h3>
                  <Badge tone="brand">#{member.order}</Badge>
                </div>
                <p className="mt-1 text-sm font-semibold text-brand-700">{member.role}</p>
                <p className="mt-2 text-sm text-ink-600">{member.bio}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={isMemberModalOpen}
        title={editingMember ? 'Edit Team Member' : 'Add Team Member'}
        onClose={closeMemberModal}
      >
        <form className="space-y-4" onSubmit={saveMember} noValidate>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Name</label>
            <Input
              value={form.name}
              onChange={(event) => updateFormField('name', event.target.value)}
              placeholder="Full name"
            />
            {fieldErrors.name ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.name}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Role</label>
            <Input
              value={form.role}
              onChange={(event) => updateFormField('role', event.target.value)}
              placeholder="Team role"
            />
            {fieldErrors.role ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.role}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Upload photo</label>
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="h-auto p-2"
              onChange={(event) =>
                updateFormField('imageFile', event.target.files?.[0] || null)
              }
            />
            {fieldErrors.image ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.image}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Description</label>
            <Textarea
              rows={4}
              value={form.bio}
              onChange={(event) => updateFormField('bio', event.target.value)}
              placeholder="Short bio shown on Team page"
            />
            {fieldErrors.bio ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.bio}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Display Order</label>
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={form.order}
              onChange={(event) => handleOrderChange(event.target.value)}
              placeholder="Display order (e.g. 1)"
            />
            {fieldErrors.order ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.order}</p> : null}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeMemberModal} disabled={isSubmittingMember}>
              Cancel
            </Button>
            <Button type="submit" className="min-w-36 whitespace-nowrap" disabled={isSubmittingMember}>
              {isSubmittingMember
                ? editingMember
                  ? 'Saving...'
                  : 'Adding...'
                : editingMember
                  ? 'Save Member'
                  : 'Add Member'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(memberToDelete)}
        title="Delete Team Member"
        onClose={() => (isDeletingMember ? null : setMemberToDelete(null))}
        className="max-w-md"
      >
        <div className="rounded-xl border border-red-100 bg-red-50/70 p-3">
          <p className="text-sm text-ink-700">
            Delete <span className="font-semibold text-ink-900">{memberToDelete?.name}</span> from the Team page?
          </p>
          <p className="mt-1 text-xs text-ink-500">This action cannot be undone.</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setMemberToDelete(null)} disabled={isDeletingMember}>
            Cancel
          </Button>
          <Button type="button" variant="danger" className="min-w-28" onClick={confirmDelete} disabled={isDeletingMember}>
            {isDeletingMember ? (
              <span className="inline-flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
                  <path d="M22 12a10 10 0 0 0-10-10" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
                Deleting...
              </span>
            ) : (
              'Delete Member'
            )}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default TeamPageManager;
