import { DurationFormat } from "@formatjs/intl-durationformat";
import BotError from "@/app/utils/error";

export type TrackbearMeasure = "word" | "time" | "page" | "chapter" | "scene" | "line";

type TrackbearApiResponse<T> =
    | { success: true; data: T }
    | { success: false; error: { code: string; message: string } };

export interface TrackbearLeaderboard {
    id: number;
    uuid: string;
    createdAt: string;
    updatedAt: string;
    state: "active" | "deleted";
    ownerId: number;
    title: string;
    description: string;
    startDate: string | null;
    endDate: string | null;
    individualGoalMode: boolean;
    fundraiserMode: boolean;
    measures: TrackbearMeasure[];
    goal: Partial<Record<TrackbearMeasure, number>> | null;
    isJoinable: boolean;
    starred?: boolean;
}

export interface TrackbearParticipant {
    id: number;
    uuid: string;
    displayName: string;
    avatar: string | null;
    color: string | null;
    goal: {
        measure: TrackbearMeasure;
        count: number;
    } | null;
    tallies: {
        uuid: string;
        date: string;
        measure: TrackbearMeasure;
        count: number;
    }[];
}

export type TrackbearData = {
    leaderboard: TrackbearLeaderboard;
    participants: (TrackbearParticipant & {
        totals: Partial<Record<TrackbearMeasure, number>>;
        deltas: Partial<Record<TrackbearMeasure, number>>;
        avatarUrl: string | null;
    })[];
};

export async function pingLeaderboard(uuid: string) {
    // TODO: The bot should probably join as a spectator with its own account instead
    const headers = { Authorization: `Bearer ${process.env.TRACKBEAR_TOKEN}`, "User-Agent": process.env.TRACKBEAR_AGENT || "WritersGuild" };
    const response = await fetch(`https://trackbear.app/api/v1/leaderboard/${encodeURIComponent(uuid)}`, { headers });
    if (!response.ok) throw new BotError(`Sorry I couldn't reach Trackbear (HTTP ${response.status})`);
    const result: TrackbearApiResponse<TrackbearLeaderboard> = await response.json();
    if (!result.success) throw new BotError(`Sorry I couldn't get the data from Trackbear.`, result.error);
    return { title: result.data.title, url: `https://trackbear.app/leaderboards/${uuid}` }
}

export async function getLeaderboard(uuid: string): Promise<TrackbearData> {
    const headers = { Authorization: `Bearer ${process.env.TRACKBEAR_TOKEN}`, "User-Agent": process.env.TRACKBEAR_AGENT || "WritersGuild" };
    
    const leaderboardResponse = await fetch(`https://trackbear.app/api/v1/leaderboard/${encodeURIComponent(uuid)}`, { headers });
    if (!leaderboardResponse.ok) throw new BotError(`Sorry I couldn't get the data from Trackbear (HTTP ${leaderboardResponse.status})`);
    
    const participantsResponse = await fetch(`https://trackbear.app/api/v1/leaderboard/${encodeURIComponent(uuid)}/participants`, { headers });
    if (!participantsResponse.ok) throw new BotError(`Sorry I couldn't get the data from Trackbear (HTTP ${participantsResponse.status})`);

    const leaderboardResult: TrackbearApiResponse<TrackbearLeaderboard> = await leaderboardResponse.json();
    const participantsResult: TrackbearApiResponse<TrackbearParticipant[]> = await participantsResponse.json();

    if (!leaderboardResult.success || !participantsResult.success) throw new BotError(`Sorry I couldn't get the data from Trackbear`);

    return {
        leaderboard: leaderboardResult.data,
        participants: participantsResult.data.map(normalizeParticipant),
    };
}

function normalizeParticipant(participant: TrackbearParticipant) {
    // Total the participant tallies
    const totals: Partial<Record<TrackbearMeasure, number>> = {};
    const deltas: Partial<Record<TrackbearMeasure, number>> = {};
    const today = new Date().toISOString().slice(0, 10);

    for (const tally of participant.tallies) {
        totals[tally.measure] = (totals[tally.measure] ?? 0) + tally.count;
        if (tally.date.startsWith(today)) deltas[tally.measure] = (deltas[tally.measure] ?? 0) + tally.count;
    }

    // Get the avatar url
    const avatarUrl = participant.avatar ? `https://trackbear.app/uploads/avatars/${participant.avatar}` : null;

    return { ...participant, totals, deltas, avatarUrl };
}

export function formatCount(measure: TrackbearMeasure, count: number, isDelta = false) {
    // Format time
    if (measure === "time") {
        const duration = new DurationFormat("en", { style: "narrow" }).format({
            hours: Math.trunc(count/60),
            minutes: count % 60
        })
        return `${isDelta && count > 0 ? "+" : ""}${duration}`;
    }
    // Format other measures
    if (isDelta) return new Intl.NumberFormat("en", { signDisplay: "exceptZero" }).format(count);
    const unit = measure + (count === 1 ? "" : "s");
    return `${new Intl.NumberFormat("en").format(count)} ${unit}`;
}