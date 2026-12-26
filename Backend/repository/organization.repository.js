import Organization from '../model/organization.model.js';

export async function createOrganization(data) {
  try {
    return await Organization.create(data);
  } catch (error) {
    throw error;
  }
}

export async function findOrganizationById(id) {
  try {
    return await Organization.findById(id);
  } catch (error) {
    throw error;
  }
}

export async function findOrganizationBySlug(slug) {
  try {
    return await Organization.findOne({ slug });
  } catch (error) {
    throw error;
  }
}

export async function updateOrganizationSettings(organizationId, slaTimeLimitMinutes) {
  try {
    return await Organization.findByIdAndUpdate(
      organizationId,
      {
        $set: {
          'settings.slaTimeLimitMinutes': slaTimeLimitMinutes,
        },
      },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );
  } catch (error) {
    throw error;
  }
}
