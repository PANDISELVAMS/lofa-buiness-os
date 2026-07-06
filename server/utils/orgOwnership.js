// Verifies that a referenced document (client, project, employee, task, etc.)
// actually belongs to the requesting user's organization before it's allowed
// to be linked. Without this, someone could pass another organization's
// document _id (guessed or observed) and silently link cross-tenant data.
export const assertBelongsToOrg = async (Model, id, organizationId, label) => {
  if (!id) return; // optional field - nothing to check
  const doc = await Model.findOne({ _id: id, organization: organizationId }).select("_id");
  if (!doc) {
    const err = new Error(`${label} not found in your organization`);
    err.statusCode = 400;
    throw err;
  }
};
