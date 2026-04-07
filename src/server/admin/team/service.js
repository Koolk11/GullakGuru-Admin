import { prisma } from '../../../lib/prisma';
import { teamPageData } from '../../../data/teamPageData';

const mapTeamMember = (item) => ({
  id: item.id,
  name: item.name,
  role: item.role,
  photoUrl: item.photoUrl,
  bio: item.bio,
  order: item.order,
  createdAt: item.createdAt.toISOString(),
  updatedAt: item.updatedAt.toISOString()
});

const validateMemberPayload = ({ name, role, bio, order, isCreate, photoUrl }) => {
  const fieldErrors = {};

  const safeName = String(name || '').trim();
  const safeRole = String(role || '').trim();
  const safeBio = String(bio || '').trim();
  const safeOrder = Number(order);
  const safePhotoUrl = String(photoUrl || '').trim();

  if (!safeName) fieldErrors.name = 'Name is required.';
  else if (safeName.length < 2 || safeName.length > 60) fieldErrors.name = 'Name should be 2-60 characters.';

  if (!safeRole) fieldErrors.role = 'Role is required.';
  else if (safeRole.length < 2 || safeRole.length > 80) fieldErrors.role = 'Role should be 2-80 characters.';

  if (!safeBio) fieldErrors.bio = 'Description is required.';
  else if (safeBio.length < 10 || safeBio.length > 500) fieldErrors.bio = 'Description should be 10-500 characters.';

  if (!Number.isInteger(safeOrder) || safeOrder < 1 || safeOrder > 999) {
    fieldErrors.order = 'Display order must be a whole number between 1 and 999.';
  }

  if (isCreate && !safePhotoUrl) {
    fieldErrors.image = 'Please upload a member photo.';
  }

  return {
    ok: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    payload: {
      name: safeName,
      role: safeRole,
      bio: safeBio,
      order: safeOrder,
      photoUrl: safePhotoUrl
    }
  };
};

const getOrCreateTeamPageContent = async () => {
  const existing = await prisma.teamPageContent.findFirst({
    orderBy: { createdAt: 'asc' }
  });
  if (existing) return existing;

  return prisma.teamPageContent.create({
    data: {
      draftHeroTitle: teamPageData.heroTitle,
      draftHeroDescription: teamPageData.heroDescription,
      publishedHeroTitle: teamPageData.heroTitle,
      publishedHeroDescription: teamPageData.heroDescription,
      publishedAt: null
    }
  });
};

export const listTeamMembersForAdmin = async () => {
  const members = await prisma.teamMember.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
  });

  return {
    ok: true,
    items: members.map(mapTeamMember)
  };
};

export const getTeamPageDraftForAdmin = async () => {
  const content = await getOrCreateTeamPageContent();

  return {
    ok: true,
    page: {
      heroTitle: content.draftHeroTitle,
      heroDescription: content.draftHeroDescription,
      publishedAt: content.publishedAt ? content.publishedAt.toISOString().slice(0, 10) : ''
    }
  };
};

export const saveTeamPageDraftForAdmin = async ({ heroTitle, heroDescription }) => {
  const safeHeroTitle = String(heroTitle || '').trim();
  const safeHeroDescription = String(heroDescription || '').trim();

  const fieldErrors = {};
  if (!safeHeroTitle) fieldErrors.heroTitle = 'Hero title is required.';
  else if (safeHeroTitle.length < 5 || safeHeroTitle.length > 120) fieldErrors.heroTitle = 'Hero title should be 5-120 characters.';

  if (!safeHeroDescription) fieldErrors.heroDescription = 'Hero description is required.';
  else if (safeHeroDescription.length < 20 || safeHeroDescription.length > 500) {
    fieldErrors.heroDescription = 'Hero description should be 20-500 characters.';
  }

  if (Object.keys(fieldErrors).length) {
    return { ok: false, status: 400, error: 'Please fix the highlighted fields.', fieldErrors };
  }

  const content = await getOrCreateTeamPageContent();
  const updated = await prisma.teamPageContent.update({
    where: { id: content.id },
    data: {
      draftHeroTitle: safeHeroTitle,
      draftHeroDescription: safeHeroDescription
    }
  });

  return {
    ok: true,
    page: {
      heroTitle: updated.draftHeroTitle,
      heroDescription: updated.draftHeroDescription,
      publishedAt: updated.publishedAt ? updated.publishedAt.toISOString().slice(0, 10) : ''
    },
    message: 'Team page draft saved.'
  };
};

export const publishTeamPageForAdmin = async () => {
  const content = await getOrCreateTeamPageContent();
  const members = await prisma.teamMember.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
  });
  const publishedAt = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.teamPageContent.update({
      where: { id: content.id },
      data: {
        publishedHeroTitle: content.draftHeroTitle,
        publishedHeroDescription: content.draftHeroDescription,
        publishedAt
      }
    });

    await tx.teamMemberPublished.deleteMany({});
    if (members.length) {
      await tx.teamMemberPublished.createMany({
        data: members.map((member) => ({
          sourceMemberId: member.id,
          name: member.name,
          role: member.role,
          photoUrl: member.photoUrl,
          bio: member.bio,
          order: member.order
        }))
      });
    }
  });

  return {
    ok: true,
    message: 'Team page published successfully.',
    publishedAt: publishedAt.toISOString().slice(0, 10)
  };
};

export const getPublishedTeamPageForWeb = async () => {
  const content = await prisma.teamPageContent.findFirst({
    orderBy: { createdAt: 'asc' }
  });
  const members = await prisma.teamMemberPublished.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
  });

  if (!content) {
    return {
      ok: true,
      page: {
        heroTitle: teamPageData.heroTitle,
        heroDescription: teamPageData.heroDescription,
        publishedAt: '',
        members: []
      }
    };
  }

  return {
    ok: true,
    page: {
      heroTitle: content.publishedHeroTitle || content.draftHeroTitle || teamPageData.heroTitle,
      heroDescription: content.publishedHeroDescription || content.draftHeroDescription || teamPageData.heroDescription,
      publishedAt: content.publishedAt ? content.publishedAt.toISOString().slice(0, 10) : '',
      members: members.map((member) => ({
        id: member.id,
        name: member.name,
        role: member.role,
        photoUrl: member.photoUrl,
        bio: member.bio,
        order: member.order
      }))
    }
  };
};

export const createTeamMemberForAdmin = async (payload) => {
  const validation = validateMemberPayload({ ...payload, isCreate: true });
  if (!validation.ok) {
    return { ok: false, status: 400, error: 'Please fix the highlighted fields.', fieldErrors: validation.fieldErrors };
  }

  const created = await prisma.teamMember.create({
    data: validation.payload
  });

  return {
    ok: true,
    item: mapTeamMember(created),
    message: 'Team member added successfully.'
  };
};

export const updateTeamMemberForAdmin = async ({ memberId, payload }) => {
  const safeMemberId = String(memberId || '').trim();
  if (!safeMemberId) {
    return { ok: false, status: 400, error: 'Invalid team member id.' };
  }

  const existing = await prisma.teamMember.findUnique({ where: { id: safeMemberId } });
  if (!existing) {
    return { ok: false, status: 404, error: 'Team member not found.' };
  }

  const mergedPayload = {
    ...payload,
    photoUrl: payload.photoUrl ? payload.photoUrl : existing.photoUrl
  };
  const validation = validateMemberPayload({ ...mergedPayload, isCreate: false });
  if (!validation.ok) {
    return { ok: false, status: 400, error: 'Please fix the highlighted fields.', fieldErrors: validation.fieldErrors };
  }

  const updated = await prisma.teamMember.update({
    where: { id: safeMemberId },
    data: validation.payload
  });

  return {
    ok: true,
    item: mapTeamMember(updated),
    message: 'Team member updated successfully.'
  };
};

export const deleteTeamMemberForAdmin = async ({ memberId }) => {
  const safeMemberId = String(memberId || '').trim();
  if (!safeMemberId) {
    return { ok: false, status: 400, error: 'Invalid team member id.' };
  }

  try {
    await prisma.teamMember.delete({
      where: { id: safeMemberId }
    });
    return {
      ok: true,
      message: 'Team member deleted successfully.'
    };
  } catch (error) {
    if (error?.code === 'P2025') {
      return { ok: false, status: 404, error: 'Team member not found.' };
    }
    throw error;
  }
};
