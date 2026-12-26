import Ticket from '../model/ticket.model.js';

export async function createTicket(data) {
  try {
    const created = await Ticket.create(data);
    return await Ticket.findOne({ _id: created._id, organizationId: created.organizationId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email');
  } catch (error) {
    throw error;
  }
}

export async function findTicketByIdInOrg(ticketId, organizationId) {
  try {
    return await Ticket.findOne({ _id: ticketId, organizationId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email');
  } catch (error) {
    throw error;
  }
}

export async function findTicketsPaginated(filter, { page = 1, limit = 10 }) {
  try {
    const skip = (page - 1) * limit;

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate('assigneeId', 'name email')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Ticket.countDocuments(filter),
    ]);

    return { tickets, total };
  } catch (error) {
    throw error;
  }
}

export async function updateTicketByIdInOrg(ticketId, organizationId, update) {
  try {
    return await Ticket.findOneAndUpdate({ _id: ticketId, organizationId }, update, {
      returnDocument: 'after',
      runValidators: true,
    })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email');
  } catch (error) {
    throw error;
  }
}
