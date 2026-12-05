import * as api from 'zitejs/api';
import type {
  ApplicationsInputType, CasinoInputType, ChannelAdminInputType, GetProfileInputType, GroupsInputType,
  LiveMessagesInputType, MarkNotificationsInputType, MessageActionInputType, ModActionInputType,
  PollInputType, ReportsInputType, ResetUsernamePasswordInputType, RewardsInputType, SendMessageInputType,
  UpdateCredentialsInputType, UpdateProfileInputType,
} from 'zitejs/api';

const sessionToken = () => typeof localStorage === 'undefined' ? undefined : localStorage.getItem('community-session') || undefined;
const withSession = <T extends object>(input: T) => ({ ...input, sessionToken: sessionToken() });

export const applications = (input: ApplicationsInputType) => api.applications(withSession(input));
export const casino = (input: CasinoInputType) => api.casino(withSession(input));
export const channelAdmin = (input: ChannelAdminInputType) => api.channelAdmin(withSession(input));
export const getProfile = (input: GetProfileInputType) => api.getProfile(withSession(input));
export const groups = (input: GroupsInputType) => api.groups(withSession(input));
export const liveMessages = (input: LiveMessagesInputType) => api.liveMessages(withSession(input));
export const markNotifications = (input: MarkNotificationsInputType) => api.markNotifications(withSession(input));
export const messageAction = (input: MessageActionInputType) => api.messageAction(withSession(input));
export const modAction = (input: ModActionInputType) => api.modAction(withSession(input));
export const poll = (input: PollInputType) => api.poll(withSession(input));
export const reports = (input: ReportsInputType) => api.reports(withSession(input));
export const resetUsernamePassword = (input: ResetUsernamePasswordInputType) => api.resetUsernamePassword(withSession(input));
export const rewards = (input: RewardsInputType) => api.rewards(withSession(input));
export const sendMessage = (input: SendMessageInputType) => api.sendMessage(withSession(input));
export const updateCredentials = (input: UpdateCredentialsInputType) => api.updateCredentials(withSession(input));
export const updateProfile = (input: UpdateProfileInputType) => api.updateProfile(withSession(input));

export { aiChat, createUsernameAccount, loginUsername, logoutUsername } from 'zitejs/api';
export type { PollOutputType, CasinoOutputType, ApplicationsOutputType, GetProfileOutputType } from 'zitejs/api';

export const getUsernameSession = sessionToken;
export const saveUsernameSession = (token: string) => localStorage.setItem('community-session', token);
export const clearUsernameSession = () => localStorage.removeItem('community-session');
