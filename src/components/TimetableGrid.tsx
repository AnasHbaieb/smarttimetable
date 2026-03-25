"use client";

/**
 * TimetableGrid
 * -------------
 * Renders a weekly calendar where:
 *   Rows  = time slots (08:00 – 16:00)
 *   Columns = days (Mon – Sat)
 *
 * Each lesson cell is colour-coded by subject and shows the subject name,
 * teacher, and classroom.  Empty cells are shown in muted grey.
 *
 * Drag-and-drop is implemented via the HTML5 Drag and Drop API.
 * Dropping a lesson onto another cell swaps the time+day assignment locally
 * (a real app would persist the change via an API call).
 */
import { useState } from "react";
import type { ScheduledLesson } from "@/lib/scheduler";
import { DAYS, DAILY_SLOTS } from "@/lib/scheduler";

// ── Subject colour palette (cycles if more than 8 subjects) ─────────────────
const SUBJECT_COLOURS: Record<string, { bg: string; text: string; border: string }> = {
  Mathematics: {
    bg: "bg-blue-100 dark:bg-blue-900",
    text: "text-blue-900 dark:text-blue-100",
    border: "border-blue-400 dark:border-blue-600",
  },
  Physics: {
    bg: "bg-purple-100 dark:bg-purple-900",
    text: "text-purple-900 dark:text-purple-100",
    border: "border-purple-400 dark:border-purple-600",
  },
  English: {
    bg: "bg-green-100 dark:bg-green-900",
    text: "text-green-900 dark:text-green-100",
    border: "border-green-400 dark:border-green-600",
  },
  History: {
    bg: "bg-yellow-100 dark:bg-yellow-900",
    text: "text-yellow-900 dark:text-yellow-100",
    border: "border-yellow-400 dark:border-yellow-600",
  },
  Chemistry: {
    bg: "bg-red-100 dark:bg-red-900",
    text: "text-red-900 dark:text-red-100",
    border: "border-red-400 dark:border-red-600",
  },
  Biology: {
    bg: "bg-teal-100 dark:bg-teal-900",
    text: "text-teal-900 dark:text-teal-100",
    border: "border-teal-400 dark:border-teal-600",
  },
};

const FALLBACK_COLOUR = {
  bg: "bg-orange-100 dark:bg-orange-900",
  text: "text-orange-900 dark:text-orange-100",
  border: "border-orange-400 dark:border-orange-600",
};

function colourFor(subject: string) {
  return SUBJECT_COLOURS[subject] ?? FALLBACK_COLOUR;
}

const DAY_LABELS: Record<string, string> = {
  MONDAY: "Mon",
  TUESDAY: "Tue",
  WEDNESDAY: "Wed",
  THURSDAY: "Thu",
  FRIDAY: "Fri",
  SATURDAY: "Sat",
};

// ── Teacher / classroom lookup maps (passed as props from the page) ──────────
export interface TeacherInfo {
  id: number;
  name: string;
  subject: string;
}

export interface ClassroomInfo {
  id: number;
  name: string;
  capacity: number;
}

interface Props {
  lessons: ScheduledLesson[];
  teachers: TeacherInfo[];
  classrooms: ClassroomInfo[];
  /** Filter: only show lessons for this studentGroupId (undefined = all) */
  filterGroupId?: number;
}

export function TimetableGrid({
  lessons: initialLessons,
  teachers,
  classrooms,
  filterGroupId,
}: Props) {
  const [lessons, setLessons] = useState<ScheduledLesson[]>(initialLessons);
  const [dragging, setDragging] = useState<ScheduledLesson | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null); // "DAY|HH:MM"

  // Rebuild lookup maps whenever lessons change
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const classroomMap = new Map(classrooms.map((c) => [c.id, c]));

  const visible = filterGroupId
    ? lessons.filter((l) => l.studentGroupId === filterGroupId)
    : lessons;

  /** Returns the lesson at a given (day, startTime) for the current filter */
  function lessonAt(day: string, startTime: string): ScheduledLesson | undefined {
    return visible.find((l) => l.day === day && l.startTime === startTime);
  }

  // ── Drag & Drop handlers ─────────────────────────────────────────────────

  function handleDragStart(lesson: ScheduledLesson) {
    setDragging(lesson);
  }

  function handleDragOver(e: React.DragEvent, key: string) {
    e.preventDefault();
    setDragOver(key);
  }

  function handleDrop(targetDay: string, targetStart: string) {
    if (!dragging) return;

    // Check if target cell is already occupied by a different lesson
    const occupant = visible.find(
      (l) =>
        l.day === targetDay &&
        l.startTime === targetStart &&
        l !== dragging
    );

    setLessons((prev) => {
      const updated = prev.map((l) => {
        if (l === dragging) {
          // Move dragged lesson to target slot
          const targetSlot = DAILY_SLOTS.find((s) => s.startTime === targetStart);
          return {
            ...l,
            day: targetDay as ScheduledLesson["day"],
            startTime: targetStart,
            endTime: targetSlot?.endTime ?? l.endTime,
          };
        }
        if (occupant && l === occupant) {
          // Swap: occupant moves to dragged lesson's original slot
          const origSlot = DAILY_SLOTS.find(
            (s) => s.startTime === dragging.startTime
          );
          return {
            ...l,
            day: dragging.day,
            startTime: dragging.startTime,
            endTime: origSlot?.endTime ?? l.endTime,
          };
        }
        return l;
      });
      return updated;
    });

    setDragging(null);
    setDragOver(null);
  }

  function handleDragEnd() {
    setDragging(null);
    setDragOver(null);
  }

  return (
    <div className="w-full overflow-x-auto rounded-xl shadow-lg">
      <table className="min-w-full border-collapse text-sm">
        {/* ── Header row ── */}
        <thead>
          <tr>
            <th className="
              w-24 min-w-[5rem] px-3 py-3 text-left font-semibold
              bg-slate-100 dark:bg-slate-800
              text-slate-600 dark:text-slate-300
              border border-slate-200 dark:border-slate-700
              sticky left-0 z-10
            ">
              Time
            </th>
            {DAYS.map((day) => (
              <th
                key={day}
                className="
                  px-3 py-3 text-center font-semibold
                  bg-slate-100 dark:bg-slate-800
                  text-slate-700 dark:text-slate-200
                  border border-slate-200 dark:border-slate-700
                  min-w-[9rem]
                "
              >
                {DAY_LABELS[day]}
              </th>
            ))}
          </tr>
        </thead>

        {/* ── Body rows ── */}
        <tbody>
          {DAILY_SLOTS.map((slot) => (
            <tr key={slot.startTime} className="group">
              {/* Time label */}
              <td className="
                px-3 py-2 text-xs font-mono text-slate-500 dark:text-slate-400
                bg-slate-50 dark:bg-slate-800/60
                border border-slate-200 dark:border-slate-700
                sticky left-0 z-10
              ">
                {slot.startTime}
                <span className="block text-slate-400 dark:text-slate-500">
                  {slot.endTime}
                </span>
              </td>

              {/* Day cells */}
              {DAYS.map((day) => {
                const lesson = lessonAt(day, slot.startTime);
                const cellKey = `${day}|${slot.startTime}`;
                const isOver = dragOver === cellKey;

                return (
                  <td
                    key={day}
                    onDragOver={(e) => handleDragOver(e, cellKey)}
                    onDrop={() => handleDrop(day, slot.startTime)}
                    className={`
                      border border-slate-200 dark:border-slate-700
                      p-1 align-top transition-colors duration-100
                      ${isOver
                        ? "bg-indigo-50 dark:bg-indigo-950 ring-2 ring-indigo-400"
                        : "bg-white dark:bg-slate-900 group-hover:bg-slate-50 dark:group-hover:bg-slate-800/40"
                      }
                    `}
                  >
                    {lesson ? (
                      <LessonCard
                        lesson={lesson}
                        teacher={teacherMap.get(lesson.teacherId)}
                        classroom={classroomMap.get(lesson.classroomId)}
                        onDragStart={() => handleDragStart(lesson)}
                        onDragEnd={handleDragEnd}
                        isDragging={dragging === lesson}
                      />
                    ) : (
                      <div className="h-16 rounded" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── LessonCard ───────────────────────────────────────────────────────────────

interface CardProps {
  lesson: ScheduledLesson;
  teacher?: TeacherInfo;
  classroom?: ClassroomInfo;
  onDragStart: () => void;
  onDragEnd: () => void;
  isDragging: boolean;
}

function LessonCard({
  lesson,
  teacher,
  classroom,
  onDragStart,
  onDragEnd,
  isDragging,
}: CardProps) {
  const colour = colourFor(lesson.subjectTitle);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      title={`${lesson.subjectTitle} — ${teacher?.name ?? "Unknown"} — ${classroom?.name ?? "?"}`}
      className={`
        cursor-grab active:cursor-grabbing
        rounded-lg border-l-4 px-2 py-1.5
        h-16 overflow-hidden select-none
        transition-opacity duration-150
        ${colour.bg} ${colour.text} ${colour.border}
        ${isDragging ? "opacity-40 scale-95" : "hover:shadow-md"}
      `}
    >
      <p className="font-semibold text-xs truncate leading-tight">
        {lesson.subjectTitle}
      </p>
      {teacher && (
        <p className="text-[10px] opacity-75 truncate mt-0.5">
          {teacher.name}
        </p>
      )}
      {classroom && (
        <p className="text-[10px] opacity-60 truncate">
          {classroom.name}
        </p>
      )}
    </div>
  );
}
