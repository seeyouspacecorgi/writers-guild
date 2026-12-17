import { DataTypes, Model } from "sequelize";
import type { InferAttributes, InferCreationAttributes } from "sequelize";
import sequelize from "@/app/utils/database";

class Timer extends Model<InferAttributes<Timer>, InferCreationAttributes<Timer>> {
    declare guildId: string | null;
    declare channelId: string;
    declare replyId: string;
    declare userId: string;
    declare notifyIds: string[];
    declare duration: number;
    declare expiresAt: Date;
}

export default sequelize.define<Timer>("Timer", {
    guildId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    channelId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    replyId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    userId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    notifyIds: {
        type: DataTypes.JSON,
        allowNull: false
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: false
    }
});
