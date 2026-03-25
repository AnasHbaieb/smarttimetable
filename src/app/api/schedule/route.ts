/**
 * POST /api/schedule
 * Runs the SmartTimetable scheduling algorithm against the data in the DB
 * and returns a fully generated weekly timetable.
 *
 * GET /api/schedule
 * Returns the demo seed data (subjects, teachers, groups, classrooms) so
 * the UI can render them even before a real DB is wired up.
 */
import { NextResponse } from "next/server";
import { buildSchedule, validateSchedule } from "@/lib/scheduler";
import type { SubjectRequest } from "@/lib/scheduler";

// ──────────────────────────────────────────────────────────────────────────────
//  Demo seed data  (replaces a real DB query for the sandbox)
// ──────────────────────────────────────────────────────────────────────────────
const DEMO_REQUESTS: SubjectRequest[] = [
  {
    subjectId: 1,
    subjectTitle: "Mathematics",
    teacherId: 1,
    classroomId: 1,
    studentGroupId: 1,
    weeklyHours: 5,
    teacherAvailability: [
      { day: "MONDAY", startTime: "08:00" },
      { day: "MONDAY", startTime: "09:00" },
      { day: "TUESDAY", startTime: "08:00" },
      { day: "TUESDAY", startTime: "10:00" },
      { day: "WEDNESDAY", startTime: "08:00" },
      { day: "THURSDAY", startTime: "09:00" },
      { day: "FRIDAY", startTime: "08:00" },
      { day: "SATURDAY", startTime: "08:00" },
    ],
  },
  {
    subjectId: 2,
    subjectTitle: "Physics",
    teacherId: 2,
    classroomId: 2,
    studentGroupId: 1,
    weeklyHours: 4,
    teacherAvailability: [
      { day: "MONDAY", startTime: "10:00" },
      { day: "TUESDAY", startTime: "09:00" },
      { day: "WEDNESDAY", startTime: "10:00" },
      { day: "THURSDAY", startTime: "08:00" },
      { day: "FRIDAY", startTime: "10:00" },
      { day: "SATURDAY", startTime: "09:00" },
    ],
  },
  {
    subjectId: 3,
    subjectTitle: "English",
    teacherId: 3,
    classroomId: 3,
    studentGroupId: 1,
    weeklyHours: 4,
    teacherAvailability: [
      { day: "MONDAY", startTime: "11:00" },
      { day: "TUESDAY", startTime: "11:00" },
      { day: "WEDNESDAY", startTime: "09:00" },
      { day: "THURSDAY", startTime: "10:00" },
      { day: "FRIDAY", startTime: "11:00" },
      { day: "SATURDAY", startTime: "10:00" },
    ],
  },
  {
    subjectId: 4,
    subjectTitle: "History",
    teacherId: 4,
    classroomId: 1,
    studentGroupId: 2,
    weeklyHours: 3,
    teacherAvailability: [
      { day: "MONDAY", startTime: "13:00" },
      { day: "WEDNESDAY", startTime: "13:00" },
      { day: "FRIDAY", startTime: "13:00" },
    ],
  },
  {
    subjectId: 5,
    subjectTitle: "Chemistry",
    teacherId: 5,
    classroomId: 2,
    studentGroupId: 2,
    weeklyHours: 4,
    teacherAvailability: [
      { day: "MONDAY", startTime: "08:00" },
      { day: "TUESDAY", startTime: "08:00" },
      { day: "WEDNESDAY", startTime: "08:00" },
      { day: "THURSDAY", startTime: "08:00" },
      { day: "FRIDAY", startTime: "08:00" },
      { day: "SATURDAY", startTime: "08:00" },
    ],
  },
  {
    subjectId: 6,
    subjectTitle: "Biology",
    teacherId: 6,
    classroomId: 3,
    studentGroupId: 2,
    weeklyHours: 3,
    teacherAvailability: [
      { day: "TUESDAY", startTime: "10:00" },
      { day: "THURSDAY", startTime: "10:00" },
      { day: "SATURDAY", startTime: "10:00" },
    ],
  },
];

export async function GET() {
  return NextResponse.json({
    requests: DEMO_REQUESTS,
    subjects: [
      { id: 1, title: "Mathematics", weeklyHours: 5 },
      { id: 2, title: "Physics", weeklyHours: 4 },
      { id: 3, title: "English", weeklyHours: 4 },
      { id: 4, title: "History", weeklyHours: 3 },
      { id: 5, title: "Chemistry", weeklyHours: 4 },
      { id: 6, title: "Biology", weeklyHours: 3 },
    ],
    teachers: [
      { id: 1, name: "Ms. Carter", subject: "Mathematics" },
      { id: 2, name: "Mr. Patel", subject: "Physics" },
      { id: 3, name: "Mrs. Johnson", subject: "English" },
      { id: 4, name: "Mr. Ahmed", subject: "History" },
      { id: 5, name: "Dr. Lee", subject: "Chemistry" },
      { id: 6, name: "Ms. Gomez", subject: "Biology" },
    ],
    classrooms: [
      { id: 1, name: "Room A101", capacity: 35 },
      { id: 2, name: "Lab B202", capacity: 28 },
      { id: 3, name: "Room C303", capacity: 32 },
    ],
    studentGroups: [
      { id: 1, grade: 10, section: "A" },
      { id: 2, grade: 10, section: "B" },
    ],
  });
}

export async function POST() {
  try {
    const result = buildSchedule(DEMO_REQUESTS);
    const violations = validateSchedule(result.scheduled);

    return NextResponse.json({
      success: violations.length === 0,
      scheduled: result.scheduled,
      unscheduled: result.unscheduled,
      gapCount: result.gapCount,
      violations,
      stats: {
        totalLessons: result.scheduled.length,
        totalGaps: result.gapCount,
        unplacedSubjects: result.unscheduled.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
