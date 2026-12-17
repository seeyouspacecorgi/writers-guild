import { DataTypes, Model } from "sequelize";
import type { CreationOptional, InferAttributes, InferCreationAttributes } from "sequelize";
import sequelize from "@/app/utils/database";

class Achievement extends Model<InferAttributes<Achievement>, InferCreationAttributes<Achievement>> {
    declare guildId: string;
    declare title: string;
    declare description: string;
    declare roleId: string;
    declare emojiId: string;
    declare attribution: "self" | "user" | "mod";
    declare group: CreationOptional<string | null>;
}

export default sequelize.define<Achievement>("Achievement", {
    guildId: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    title: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    description: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    roleId: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    emojiId: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    attribution: {
        type: DataTypes.ENUM("self", "user", "mod"),
        allowNull: false
    },
    group: { 
        type: DataTypes.STRING, 
        allowNull: true 
    }
});
