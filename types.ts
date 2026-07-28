export interface PlayerProfile {
    id: string;
    name: string;
    avatar: string;
    email?: string;
    highScore: number;
    totalJumps: number;
    caloriesBurned: number;
    playedGames: number;
    workoutSeconds?: number;
    dailyCalorieGoal?: number;
    createdAt: number;
}

export interface LeaderboardEntry {
    id: string;
    name: string;
    avatar: string;
    score: number;
    jumps: number;
    calories: number;
    date: string;
    isCurrentPlayer?: boolean;
}
