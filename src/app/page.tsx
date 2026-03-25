import { redirect } from "next/navigation";

/**
 * Root route  /
 * Immediately redirects to the timetable dashboard.
 */
export default function Home() {
  redirect("/timetable");
}
