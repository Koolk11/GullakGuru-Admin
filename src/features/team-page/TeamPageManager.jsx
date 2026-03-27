import { useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Textarea } from '../../components/ui';
import { teamPageData } from '../../data';

const initialMemberForm = {
  name: '',
  role: '',
  photoUrl: '',
  bio: '',
  order: 1
};

const formatDate = () => new Date().toISOString().slice(0, 10);

const createIdAllocator = (existingItems, prefix) => {
  const largest = existingItems.reduce((maxValue, item) => {
    const match = String(item.id).match(/\d+$/);
    if (!match) return maxValue;
    return Math.max(maxValue, Number(match[0]));
  }, 0);

  let nextNumber = largest + 1;
  return () => {
    const id = `${prefix}${String(nextNumber).padStart(3, '0')}`;
    nextNumber += 1;
    return id;
  };
};

function TeamPageManager() {
  const [heroTitle, setHeroTitle] = useState(teamPageData.heroTitle);
  const [heroDescription, setHeroDescription] = useState(teamPageData.heroDescription);
  const [publishedAt, setPublishedAt] = useState(teamPageData.publishedAt);
  const [members, setMembers] = useState(teamPageData.members);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState(initialMemberForm);
  const [statusMessage, setStatusMessage] = useState('');

  const sortedMembers = useMemo(
    () => [...members].sort((a, b) => Number(a.order) - Number(b.order)),
    [members]
  );

  const teamSummary = useMemo(
    () => ({
      total: members.length,
      lastPublished: publishedAt || 'Not published yet'
    }),
    [members.length, publishedAt]
  );

  const closeMemberModal = () => {
    setIsMemberModalOpen(false);
    setEditingMember(null);
    setForm(initialMemberForm);
  };

  const openAddModal = () => {
    setEditingMember(null);
    setForm({ ...initialMemberForm, order: members.length + 1 });
    setIsMemberModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setForm({
      name: member.name,
      role: member.role,
      photoUrl: member.photoUrl,
      bio: member.bio,
      order: member.order
    });
    setIsMemberModalOpen(true);
  };

  const saveMember = (event) => {
    event.preventDefault();

    if (editingMember) {
      setMembers((prev) =>
        prev.map((member) =>
          member.id === editingMember.id
            ? {
                ...member,
                ...form,
                order: Number(form.order)
              }
            : member
        )
      );
      closeMemberModal();
      return;
    }

    const nextMemberId = createIdAllocator(members, 'TM-');
    const newMember = {
      id: nextMemberId(),
      ...form,
      order: Number(form.order)
    };
    setMembers((prev) => [...prev, newMember]);
    closeMemberModal();
  };

  const confirmDelete = () => {
    if (!memberToDelete) return;
    setMembers((prev) => prev.filter((member) => member.id !== memberToDelete.id));
    setMemberToDelete(null);
  };

  const publishTeamPage = () => {
    const publishDate = formatDate();
    setPublishedAt(publishDate);
    setStatusMessage(`Team page published on ${publishDate}.`);
  };

  const savePageContent = () => {
    setStatusMessage('Team page draft saved. Click "Publish Team Page" when ready for students.');
  };

  return (
    <div>
      <PageHeader
        title="Team Page Management"
        subtitle="Edit static Team page content, member photos, and bios from one modern editor."
        actionLabel="Add Team Member"
        onAction={openAddModal}
        rightSlot={
          <Button type="button" variant="outline" onClick={publishTeamPage}>
            Publish Team Page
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
            <Input value={heroTitle} onChange={(event) => setHeroTitle(event.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Hero description</label>
            <Textarea
              rows={3}
              value={heroDescription}
              onChange={(event) => setHeroDescription(event.target.value)}
              required
            />
          </div>
          <div className="flex justify-end">
            <Button type="button" onClick={savePageContent}>
              Save Draft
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
                <img src={member.photoUrl} alt={member.name} className="h-full w-full object-contain object-top p-2" />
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
        <form className="space-y-4" onSubmit={saveMember}>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Name</label>
            <Input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Full name"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Role</label>
            <Input
              value={form.role}
              onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
              placeholder="Team role"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Photo URL</label>
            <Input
              value={form.photoUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, photoUrl: event.target.value }))}
              placeholder="https://..."
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Upload photo placeholder</label>
            <Input type="file" accept="image/*" className="h-auto p-2" />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Description</label>
            <Textarea
              rows={4}
              value={form.bio}
              onChange={(event) => setForm((prev) => ({ ...prev, bio: event.target.value }))}
              placeholder="Short bio shown on Team page"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Display Order</label>
            <Input
              type="number"
              min={1}
              value={form.order}
              onChange={(event) => setForm((prev) => ({ ...prev, order: Number(event.target.value) }))}
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeMemberModal}>
              Cancel
            </Button>
            <Button type="submit">{editingMember ? 'Save Changes' : 'Add Member'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(memberToDelete)}
        title="Delete Team Member"
        onClose={() => setMemberToDelete(null)}
        className="max-w-md"
      >
        <p className="text-sm text-ink-600">
          Delete <span className="font-semibold text-ink-900">{memberToDelete?.name}</span> from the Team page?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setMemberToDelete(null)}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete}>
            Delete Member
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default TeamPageManager;
