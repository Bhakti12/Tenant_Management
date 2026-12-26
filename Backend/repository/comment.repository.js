import Comment from '../model/comment.model.js';

export async function createComment(data) {
  try {
    const created = await Comment.create(data);
    return await Comment.findOne({
      _id: created._id,
      organizationId: created.organizationId,
    }).populate('userId', 'name email');
  } catch (error) {
    throw error;
  }
}

export async function findCommentsByTicketInOrg(ticketId, organizationId) {
  try {
    return await Comment.find({ ticketId, organizationId })
      .populate('userId', 'name email')
      .sort({ createdAt: 1 });
  } catch (error) {
    throw error;
  }
}
