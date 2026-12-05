import * as api from 'zitejs/api';
import type {
  ApplicationsInputType, CasinoInputType, ChannelAdminInputType, CreateUsernameAccountInputType, GetProfileInputType, GroupsInputType,
  LiveMessagesInputType, LoginUsernameInputType, MarkNotificationsInputType, MessageActionInputType, ModActionInputType, ModPanelInputType,
  PollInputType, ReportsInputType, ResetUsernamePasswordInputType, RewardsInputType, SendMessageInputType, SiteUpdateInputType,
  UpdateCredentialsInputType, UpdateProfileInputType,
} from 'zitejs/api';
import { browserIdentity } from './browserIdentity';

const sessionToken = () => typeof localStorage === 'undefined' ? undefined : localStorage.getItem('community-session') || undefined;
const withSession = <T extends object>(input: T) => ({ ...input, sessionToken: sessionToken() });
const withIdentity = async <T extends object>(input: T) => ({ ...input, ...await browserIdentity() });

export const applications = (input: ApplicationsInputType) => api.applications(withSession(input));
export const casino = (input: CasinoInputType) => api.casino(withSession(input));
export const channelAdmin = (input: ChannelAdminInputType) => api.channelAdmin(withSession(input));
export const getProfile = (input: GetProfileInputType) => api.getProfile(withSession(input));
export const groups = (input: GroupsInputType) => api.groups(withSession(input));
export const liveMessages = (input: LiveMessagesInputType) => api.liveMessages(withSession(input));
export const markNotifications = (input: MarkNotificationsInputType) => api.markNotifications(withSession(input));
export const messageAction = (input: MessageActionInputType) => api.messageAction(withSession(input));
export const modAction = (input: ModActionInputType) => api.modAction(withSession(input));
export const modPanel = (input: ModPanelInputType) => api.modPanel(withSession(input));
export const poll = async (input: PollInputType) => api.poll(await withIdentity(withSession(input)));
export const reports = (input: ReportsInputType) => api.reports(withSession(input));
export const resetUsernamePassword = (input: ResetUsernamePasswordInputType) => api.resetUsernamePassword(withSession(input));
export const rewards = (input: RewardsInputType) => api.rewards(withSession(input));
export const sendMessage = (input: SendMessageInputType) => api.sendMessage(withSession(input));
export const siteUpdate = (input: SiteUpdateInputType) => api.siteUpdate(withSession(input));
export const updateCredentials = (input: UpdateCredentialsInputType) => api.updateCredentials(withSession(input));
export const updateProfile = (input: UpdateProfileInputType) => api.updateProfile(withSession(input));
export const createUsernameAccount = async (input: CreateUsernameAccountInputType) => api.createUsernameAccount(await withIdentity(input));
export const loginUsername = async (input: LoginUsernameInputType) => api.loginUsername(await withIdentity(input));
export { aiChat, logoutUsername } from 'zitejs/api';
export type { PollOutputType, ModPanelOutputType, CasinoOutputType, ApplicationsOutputType, GetProfileOutputType } from 'zitejs/api';

export const getUsernameSession = sessionToken;
export const saveUsernameSession = (token: string) => localStorage.setItem('community-session', token);
export const clearUsernameSession = () => localStorage.removeItem('community-session');
