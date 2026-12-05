import { createFileRoute } from '@tanstack/react-router';
import { anyone } from 'zitejs/start';
import { classicAnswers, classicHandlers } from '../../lib/classicApi';
import { aiChat } from '../../functions/aiChat.functions';
import { applications } from '../../functions/applications.functions';
import { casino } from '../../functions/casino.functions';
import { channelAdmin } from '../../functions/channelAdmin.functions';
import { createUsernameAccount } from '../../functions/createUsernameAccount.functions';
import { getProfile } from '../../functions/getProfile.functions';
import { groups } from '../../functions/groups.functions';
import { liveMessages } from '../../functions/liveMessages.functions';
import { loginUsername } from '../../functions/loginUsername.functions';
import { logoutUsername } from '../../functions/logoutUsername.functions';
import { markNotifications } from '../../functions/markNotifications.functions';
import { messageAction } from '../../functions/messageAction.functions';
import { modAction } from '../../functions/modAction.functions';
import { modPanel } from '../../functions/modPanel.functions';
import { poll } from '../../functions/poll.functions';
import { reports } from '../../functions/reports.functions';
import { resetUsernamePassword } from '../../functions/resetUsernamePassword.functions';
import { rewards } from '../../functions/rewards.functions';
import { sendMessage } from '../../functions/sendMessage.functions';
import { siteUpdate } from '../../functions/siteUpdate.functions';
import { updateCredentials } from '../../functions/updateCredentials.functions';
import { updateProfile } from '../../functions/updateProfile.functions';

// Classic's /api/<id> URLs, for callers outside the app. Outside callers reach the publicFn ones; a signedInFn
// answers only the app's own pages. Delete this file and src/lib/classicApi.ts once nothing calls them.
const functions = {
  aiChat,
  applications,
  casino,
  channelAdmin,
  createUsernameAccount,
  getProfile,
  groups,
  liveMessages,
  loginUsername,
  logoutUsername,
  markNotifications,
  messageAction,
  modAction,
  modPanel,
  poll,
  reports,
  resetUsernamePassword,
  rewards,
  sendMessage,
  siteUpdate,
  updateCredentials,
  updateProfile,
};

export const Route = createFileRoute('/api/$endpoint')({
  // The browser's bundle keeps staticData, and with it these functions, which is what keeps them in the build.
  staticData: { description: "Classic's /api/<id> URLs", classicApi: Object.keys(functions) },
  server: {
    middleware: [classicAnswers, anyone],
    handlers: classicHandlers(functions),
  },
});
