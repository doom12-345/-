import { pgTable, serial, timestamp, varchar, integer, jsonb, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"


export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

/**
 * 分析历史表：存储每次小红书笔记分析的结果
 */
export const analysisHistory = pgTable(
	"analysis_history",
	{
		id: serial().primaryKey(),
		note_url: varchar("note_url", { length: 500 }).notNull(),
		note_title: varchar("note_title", { length: 200 }),
		note_cover: varchar("note_cover", { length: 500 }),
		analysis_result: jsonb("analysis_result").notNull().$type<{
			title_analysis: {
				score: number;
				suggestions: string[];
			};
			cover_analysis: {
				score: number;
				suggestions: string[];
			};
			content_analysis: {
				score: number;
				structure: string;
				suggestions: string[];
			};
			tag_analysis: {
				score: number;
				tags: string[];
				suggestions: string[];
			};
		}>(),
		total_score: integer("total_score").notNull(),
		created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	},
	(table) => [
		index("analysis_history_created_at_idx").on(table.created_at),
	]
);

/**
 * 笔记对比表：存储多笔记对比的组信息
 */
export const noteComparison = pgTable(
	"note_comparison",
	{
		id: serial().primaryKey(),
		comparison_name: varchar("comparison_name", { length: 200 }),
		note_urls: jsonb("note_urls").notNull().$type<string[]>(),
		comparison_result: jsonb("comparison_result").$type<{
			common_patterns: string[];
			key_differences: string[];
			best_practices: string[];
		}>(),
		created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	},
	(table) => [
		index("note_comparison_created_at_idx").on(table.created_at),
	]
);

// 类型导出
export type AnalysisHistory = typeof analysisHistory.$inferSelect;
export type NoteComparison = typeof noteComparison.$inferSelect;
