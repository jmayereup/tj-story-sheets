# PocketBase Collection Setup (`pb.teacherjake.com`)

Create the following two **base** collections in the PocketBase Admin UI (`https://pb.teacherjake.com/_/`).

---

## 1. `story_sheets` (Base Collection)

Stores all generated reading comprehension worksheets publicly. Only admins can delete records; creators and admins can update them.

### Fields

| Field Name | Type | Options / Constraints |
| --- | --- | --- |
| `user` | `relation` | Collection: `users`, Max select: `1`, Required: `true`, Cascade delete: `false` |
| `title` | `text` | Required: `true` |
| `englishTitle` | `text` | Optional |
| `language` | `select` | Required: `true`, Max select: `1`, Values: `en`, `es`, `fr`, `de`, `it`, `pt`, `zh`, `ja`, `ko`, `th` |
| `difficulty` | `number` | Required: `true`, Min: `1`, Max: `5`, No decimals (`onlyInt: true`) |
| `topic` | `text` | Optional |
| `illustrationTheme` | `select` | Required: `true`, Max select: `1`, Values: `woodland`, `space`, `garden`, `ocean` |
| `illustration` | `file` | Max select: `1`, Max size: `5242880` (5 MB), Mime types: `image/png`, `image/jpeg`, `image/webp` |
| `illustrationAlt` | `text` | Optional |
| `useCustomIllustration` | `bool` | Default: `false` |
| `content` | `json` | Required: `true` — stores `{ paragraphs, vocabulary, questions, parentNote, labels }` |
| `questionsInEnglish` | `bool` | Default: `false` |
| `wordCount` | `number` | No decimals (`onlyInt: true`) |

### Indexes

```sql
CREATE INDEX idx_story_sheets_created ON story_sheets (created);
CREATE INDEX idx_story_sheets_user_created ON story_sheets (user, created);
CREATE INDEX idx_story_sheets_lang_diff ON story_sheets (language, difficulty);
```

### API Rules

| Action | Rule |
| --- | --- |
| **List** | *(empty string — intentionally public)* |
| **View** | *(empty string — intentionally public)* |
| **Create** | `@request.auth.id != "" && @request.body.user = @request.auth.id` |
| **Update** | `@request.auth.id != "" && (user = @request.auth.id || @request.auth.isAdmin = true) && (@request.body.user:isset = false || @request.body.user = user)` |
| **Delete** | `@request.auth.isAdmin = true` |

---

## 2. `story_sheet_flags` (Base Collection)

Stores user-submitted deletion flags with a category and reason, keeping `story_sheets` update permissions restricted to owners/admins.

### Fields

| Field Name | Type | Options / Constraints |
| --- | --- | --- |
| `storySheet` | `relation` | Collection: `story_sheets`, Max select: `1`, Required: `true`, Cascade delete: `true` |
| `reportedBy` | `relation` | Collection: `users`, Max select: `1`, Required: `true`, Cascade delete: `false` |
| `category` | `select` | Max select: `1`, Values: `inappropriate`, `inaccurate`, `formatting`, `duplicate`, `other` |
| `reason` | `text` | Required: `true`, Min length: `5`, Max length: `500` |
| `status` | `select` | Required: `true`, Max select: `1`, Values: `open`, `dismissed`, `resolved` |
| `adminNote` | `text` | Optional |

### Indexes

```sql
CREATE UNIQUE INDEX idx_story_sheet_flags_unique_reporter ON story_sheet_flags (storySheet, reportedBy);
CREATE INDEX idx_story_sheet_flags_status_created ON story_sheet_flags (status, created);
```

### API Rules

| Action | Rule |
| --- | --- |
| **List** | `@request.auth.isAdmin = true || reportedBy = @request.auth.id` |
| **View** | `@request.auth.isAdmin = true || reportedBy = @request.auth.id` |
| **Create** | `@request.auth.id != "" && @request.body.reportedBy = @request.auth.id && (@request.body.status:isset = false || @request.body.status = "open")` |
| **Update** | `@request.auth.isAdmin = true` |
| **Delete** | `@request.auth.isAdmin = true` |
