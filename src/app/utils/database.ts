import { Sequelize } from "sequelize";

const storage = process.env.NODE_ENV === "production" ? "database.production.sqlite" : "database.sqlite";

const sequelize = new Sequelize("database", "user", "password", {
    dialect: "sqlite",
    host: "localhost",
    storage,
    logging: false
});

export default sequelize;