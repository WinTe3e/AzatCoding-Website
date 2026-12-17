import handler from "vinext/server/fetch-handler"
import { reminders } from "../app/api/team.js"

export default {
  ...handler,
  scheduled(event: { scheduledTime: number }) {
    return reminders(event.scheduledTime)
  },
}
