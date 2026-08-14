import knexLib, { Client, Knex } from "knex";
import config from "./knexfile";

const db = knexLib(config.development);

export default db;
