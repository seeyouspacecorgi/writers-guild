import { DataTypes, Model } from "sequelize";
import type { InferAttributes, InferCreationAttributes } from "sequelize";
import sequelize from "@/app/utils/database";

class Leaderboard extends Model<InferAttributes<Leaderboard>, InferCreationAttributes<Leaderboard>> {
    declare guildId: string;
    declare leaderboardId: string;
}

export default sequelize.define<Leaderboard>("Leaderboard", {
    guildId: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true
    },
    leaderboardId: {
        type: DataTypes.STRING,
        allowNull: false
    }
});