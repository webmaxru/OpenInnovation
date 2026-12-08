import { sessionUser } from "@/lib/auth";
import { ensure, eventById, organizer } from "@/lib/domain";
import {
  calendarDate,
  calendarText,
  csvCell,
  foldCalendarLine,
} from "@/lib/exports";
import { failure } from "@/lib/http";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; action: string }> },
) {
  try {
    const { id, action } = await context.params;
    const state = await store().read();
    const user = await sessionUser(state);
    const event = eventById(state, user, id);
    if (action === "export") {
      ensure(
        user && organizer(state, user, id),
        "Organizer access is required to export registration data.",
        403,
      );
      const rows = [
        ["Display name", "Status", "Modes", "Venue", "Consent version"],
        ...state.registrations
          .filter((r) => r.eventId === id)
          .map((r) => [
            state.users.find((u) => u.id === r.userId)?.name ??
              "Former participant",
            r.status,
            r.modes.join("; "),
            r.venue,
            String(r.policyVersion),
          ]),
      ];
      return new Response(
        `\uFEFF${rows.map((r) => r.map(csvCell).join(",")).join("\r\n")}`,
        {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="registrations-${id}.csv"`,
            "Cache-Control": "private, no-store",
          },
        },
      );
    }
    ensure(action === "calendar", "Not found.", 404);
    const stamp = calendarDate(new Date().toISOString());
    const entries = Object.entries(event.windows).map(([key, value]) => ({
      id: `${id}-${key}`,
      title: `${event.title}: ${key}`,
      start: value.opensAt,
      end: value.closesAt,
      description:
        "Closing time is exclusive. Check the platform for current rules.",
      location: "",
      version: event.version,
      cancelled: event.status === "archived",
    }));
    entries.push(
      ...state.sessions
        .filter((s) => s.eventId === id)
        .map((s) => ({
          id: s.id,
          title: s.title,
          start: s.startsAt,
          end: s.endsAt,
          description: s.description,
          location: s.location,
          version: s.version,
          cancelled: s.cancelled,
        })),
    );
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//OpenInnovation//Event Calendar//EN",
      "CALSCALE:GREGORIAN",
      ...entries.flatMap((e) => [
        "BEGIN:VEVENT",
        `UID:${e.id}@openinnovation`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${calendarDate(e.start)}`,
        `DTEND:${calendarDate(e.end)}`,
        `SEQUENCE:${e.version}`,
        `SUMMARY:${calendarText(e.title)}`,
        `DESCRIPTION:${calendarText(e.description)}`,
        `LOCATION:${calendarText(e.location)}`,
        `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`,
        "END:VEVENT",
      ]),
      "END:VCALENDAR",
    ];
    return new Response(`${lines.map(foldCalendarLine).join("\r\n")}\r\n`, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="event-${id}.ics"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return failure(error);
  }
}
