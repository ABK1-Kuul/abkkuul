/** Page fragment of each discovery panel. Links use these, so they can be shared. */
export const PROFILE_PANEL = "about";
export const projectPanel = (projectId: string) => `project-${projectId}`;
/** Job IDs already start with "mission-". */
export const missionPanel = (jobId: string) => jobId;
export const skillPanel = (skillId: string) => `skill-${skillId}`;
/** A skill's panel, at the moon of one project that uses it. */
export const skillPlace = (skillId: string, projectId: string) =>
  `${skillPanel(skillId)}-at-${projectId}`;

/** Header element that receives the explore button once 3D is running. */
export const EXPLORE_SLOT = "explore-slot";
/** Place in the intro for the same invitation, in more words. */
export const INTRO_EXPLORE_SLOT = "intro-explore-slot";
