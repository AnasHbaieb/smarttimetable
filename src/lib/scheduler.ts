/**
 * SmartTimetable — Scheduling Algorithm
 * ======================================
 * Distributes subject lessons across a Mon–Sat grid while:
 *  1. Preventing teacher double-booking at the same (day, startTime).
 *  2. Preventing classroom double-booking at the same (day, startTime).
 *  3. Preventing a student group from having two lessons at the same time.
 *  4. Minimising gaps (free periods sandwiched between lessons) for students.
 *
 * The algorithm uses a greedy slot-filling approach guided by a gap-penalty
 * heuristic.  For most school sizes this runs in milliseconds.  For larger
 * inputs a backtracking + constraint-propagation approach can replace it.
 */

// ─────────────────────────────────────────────────────────────────────────────
//  Types (mirroring the Prisma models – no DB import required for pure logic)
// ─────────────────────────────────────────────────────────────────────────────

export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY";

export const DAYS: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

/** A single time slot in the school day, e.g. "08:00" – "09:00" */
export interface TimeSlot {
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
}

/** All time slots the school uses each day */
export const DAILY_SLOTS: TimeSlot[] = [
  { startTime: "08:00", endTime: "09:00" },
  { startTime: "09:00", endTime: "10:00" },
  { startTime: "10:00", endTime: "11:00" },
  { startTime: "11:00", endTime: "12:00" },
  // 12:00-13:00 is lunch – deliberately skipped
  { startTime: "13:00", endTime: "14:00" },
  { startTime: "14:00", endTime: "15:00" },
  { startTime: "15:00", endTime: "16:00" },
];

/** Input descriptor for a single subject that needs to be scheduled */
export interface SubjectRequest {
  subjectId: number;
  subjectTitle: string;
  teacherId: number;
  classroomId: number;
  studentGroupId: number;
  weeklyHours: number; // total lessons to place Mon–Sat
  /** Days+times the teacher is available  */
  teacherAvailability: { day: DayOfWeek; startTime: string }[];
}

/** One generated lesson entry (maps directly to the Lesson model) */
export interface ScheduledLesson {
  subjectId: number;
  subjectTitle: string;
  teacherId: number;
  classroomId: number;
  studentGroupId: number;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Conflict Registry
//  Tracks which (day, startTime) combinations are already occupied per entity.
// ─────────────────────────────────────────────────────────────────────────────

type OccupiedSet = Set<string>; // key = "DAY|HH:MM"

function slotKey(day: DayOfWeek, startTime: string): string {
  return `${day}|${startTime}`;
}

interface ConflictRegistry {
  byTeacher: Map<number, OccupiedSet>;
  byClassroom: Map<number, OccupiedSet>;
  byGroup: Map<number, OccupiedSet>;
}

function createRegistry(): ConflictRegistry {
  return {
    byTeacher: new Map(),
    byClassroom: new Map(),
    byGroup: new Map(),
  };
}

function isOccupied(
  registry: ConflictRegistry,
  lesson: Omit<ScheduledLesson, "subjectTitle" | "endTime">
): boolean {
  const key = slotKey(lesson.day, lesson.startTime);
  return (
    (registry.byTeacher.get(lesson.teacherId)?.has(key) ?? false) ||
    (registry.byClassroom.get(lesson.classroomId)?.has(key) ?? false) ||
    (registry.byGroup.get(lesson.studentGroupId)?.has(key) ?? false)
  );
}

function markOccupied(
  registry: ConflictRegistry,
  lesson: ScheduledLesson
): void {
  const key = slotKey(lesson.day, lesson.startTime);

  if (!registry.byTeacher.has(lesson.teacherId)) {
    registry.byTeacher.set(lesson.teacherId, new Set());
  }
  if (!registry.byClassroom.has(lesson.classroomId)) {
    registry.byClassroom.set(lesson.classroomId, new Set());
  }
  if (!registry.byGroup.has(lesson.studentGroupId)) {
    registry.byGroup.set(lesson.studentGroupId, new Set());
  }

  registry.byTeacher.get(lesson.teacherId)!.add(key);
  registry.byClassroom.get(lesson.classroomId)!.add(key);
  registry.byGroup.get(lesson.studentGroupId)!.add(key);
}

// ─────────────────────────────────────────────────────────────────────────────
//  Gap-penalty heuristic
//  Calculates how many "gap slots" a student group would have on `day` if we
//  add a lesson at `candidateStart`.  Lower score = better.
//
//  A "gap" is a free DAILY_SLOT that falls between the first and last lesson
//  of that group on that day.
// ─────────────────────────────────────────────────────────────────────────────

function gapPenalty(
  groupId: number,
  day: DayOfWeek,
  candidateStart: string,
  existingLessons: ScheduledLesson[]
): number {
  // Collect indices of currently booked slots for this group on this day
  const bookedIndices = existingLessons
    .filter((l) => l.studentGroupId === groupId && l.day === day)
    .map((l) => DAILY_SLOTS.findIndex((s) => s.startTime === l.startTime))
    .filter((i) => i !== -1);

  const candidateIdx = DAILY_SLOTS.findIndex(
    (s) => s.startTime === candidateStart
  );
  if (candidateIdx === -1) return Infinity;

  const allIndices = [...bookedIndices, candidateIdx].sort((a, b) => a - b);
  if (allIndices.length < 2) return 0;

  const first = allIndices[0];
  const last = allIndices[allIndices.length - 1];

  // Gaps = slots between first and last that are NOT in allIndices
  let gaps = 0;
  for (let i = first + 1; i < last; i++) {
    if (!allIndices.includes(i)) gaps++;
  }
  return gaps;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Conflict validators (exported for unit-testing)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns true when placing `candidate` would NOT break any hard constraint.
 */
export function isValidPlacement(
  candidate: Omit<ScheduledLesson, "subjectTitle" | "endTime">,
  registry: ConflictRegistry
): boolean {
  return !isOccupied(registry, candidate);
}

/**
 * Given a list of already-scheduled lessons, checks every hard constraint
 * and returns a list of violation messages.  Empty array = no conflicts.
 */
export function validateSchedule(lessons: ScheduledLesson[]): string[] {
  const errors: string[] = [];
  const teacherMap = new Map<string, ScheduledLesson>();
  const classroomMap = new Map<string, ScheduledLesson>();
  const groupMap = new Map<string, ScheduledLesson>();

  for (const lesson of lessons) {
    const key = slotKey(lesson.day, lesson.startTime);

    const tKey = `${lesson.teacherId}|${key}`;
    if (teacherMap.has(tKey)) {
      const other = teacherMap.get(tKey)!;
      errors.push(
        `Teacher ${lesson.teacherId} double-booked on ${lesson.day} @ ${lesson.startTime} ` +
          `(${lesson.subjectTitle} vs ${other.subjectTitle})`
      );
    } else {
      teacherMap.set(tKey, lesson);
    }

    const cKey = `${lesson.classroomId}|${key}`;
    if (classroomMap.has(cKey)) {
      const other = classroomMap.get(cKey)!;
      errors.push(
        `Classroom ${lesson.classroomId} double-booked on ${lesson.day} @ ${lesson.startTime} ` +
          `(${lesson.subjectTitle} vs ${other.subjectTitle})`
      );
    } else {
      classroomMap.set(cKey, lesson);
    }

    const gKey = `${lesson.studentGroupId}|${key}`;
    if (groupMap.has(gKey)) {
      const other = groupMap.get(gKey)!;
      errors.push(
        `Student group ${lesson.studentGroupId} double-booked on ${lesson.day} @ ${lesson.startTime} ` +
          `(${lesson.subjectTitle} vs ${other.subjectTitle})`
      );
    } else {
      groupMap.set(gKey, lesson);
    }
  }

  return errors;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Main scheduler
// ─────────────────────────────────────────────────────────────────────────────

export interface SchedulerResult {
  scheduled: ScheduledLesson[];
  unscheduled: { request: SubjectRequest; remaining: number }[];
  gapCount: number; // total gap-slots across all groups & days
}

/**
 * Greedy gap-minimising scheduler.
 *
 * Step-by-step logic
 * ------------------
 * 1. Sort subject requests by fewest available slots first (most constrained
 *    resources are placed first — "Fail-First" heuristic).
 * 2. For each subject request, iterate over candidate (day, slot) pairs.
 * 3. Filter candidates to those where the teacher is available AND the slot
 *    has not been claimed by the teacher, classroom, or student group.
 * 4. Among valid candidates, rank by ascending gap-penalty (prefer the slot
 *    that creates the fewest free periods for the student group).
 * 5. Place the lesson in the best candidate, mark it in the registry, and
 *    decrement the remaining weekly-hour counter.
 * 6. After all requests, compute total gap count for reporting.
 */
export function buildSchedule(
  requests: SubjectRequest[]
): SchedulerResult {
  const registry = createRegistry();
  const scheduled: ScheduledLesson[] = [];
  const unscheduled: SchedulerResult["unscheduled"] = [];

  // Step 1 — most constrained first
  const sorted = [...requests].sort(
    (a, b) => a.teacherAvailability.length - b.teacherAvailability.length
  );

  for (const req of sorted) {
    let remaining = req.weeklyHours;

    // Build ordered candidate list: all (day, slot) pairs
    const candidates: { day: DayOfWeek; slot: TimeSlot }[] = [];
    for (const day of DAYS) {
      for (const slot of DAILY_SLOTS) {
        candidates.push({ day, slot });
      }
    }

    // Step 2–5: try to place `remaining` lessons
    for (let pass = 0; pass < candidates.length && remaining > 0; pass++) {
      // Rank valid candidates by gap penalty
      const valid = candidates.filter(({ day, slot }) => {
        // Must be within teacher availability
        const teacherFree = req.teacherAvailability.some(
          (av) => av.day === day && av.startTime === slot.startTime
        );
        if (!teacherFree) return false;

        // Must not conflict with teacher, classroom, or group
        return isValidPlacement(
          {
            teacherId: req.teacherId,
            classroomId: req.classroomId,
            studentGroupId: req.studentGroupId,
            subjectId: req.subjectId,
            day,
            startTime: slot.startTime,
          },
          registry
        );
      });

      if (valid.length === 0) break;

      // Sort by gap penalty (ascending), then by day index (spread evenly)
      valid.sort((a, b) => {
        const gapA = gapPenalty(
          req.studentGroupId,
          a.day,
          a.slot.startTime,
          scheduled
        );
        const gapB = gapPenalty(
          req.studentGroupId,
          b.day,
          b.slot.startTime,
          scheduled
        );
        if (gapA !== gapB) return gapA - gapB;
        return DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
      });

      const best = valid[0];

      const lesson: ScheduledLesson = {
        subjectId: req.subjectId,
        subjectTitle: req.subjectTitle,
        teacherId: req.teacherId,
        classroomId: req.classroomId,
        studentGroupId: req.studentGroupId,
        day: best.day,
        startTime: best.slot.startTime,
        endTime: best.slot.endTime,
      };

      scheduled.push(lesson);
      markOccupied(registry, lesson);
      remaining--;

      // Remove placed slot from candidates to avoid re-placement
      const idx = candidates.findIndex(
        (c) => c.day === best.day && c.slot.startTime === best.slot.startTime
      );
      if (idx !== -1) candidates.splice(idx, 1);
    }

    if (remaining > 0) {
      unscheduled.push({ request: req, remaining });
    }
  }

  // Step 6 — count total gaps
  const gapCount = countTotalGaps(scheduled);

  return { scheduled, unscheduled, gapCount };
}

/**
 * Count all gap-slots across all (group, day) combinations in a finished
 * schedule.  Used for quality reporting and comparing scheduler runs.
 */
export function countTotalGaps(lessons: ScheduledLesson[]): number {
  let total = 0;

  const groups = [...new Set(lessons.map((l) => l.studentGroupId))];
  for (const groupId of groups) {
    for (const day of DAYS) {
      const indices = lessons
        .filter((l) => l.studentGroupId === groupId && l.day === day)
        .map((l) => DAILY_SLOTS.findIndex((s) => s.startTime === l.startTime))
        .filter((i) => i !== -1)
        .sort((a, b) => a - b);

      if (indices.length < 2) continue;
      const first = indices[0];
      const last = indices[indices.length - 1];
      for (let i = first + 1; i < last; i++) {
        if (!indices.includes(i)) total++;
      }
    }
  }

  return total;
}
