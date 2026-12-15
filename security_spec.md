# Firestore Security Specification

## 1. Data Invariants
1. All public portfolio CMS collections (`navItems`, `heroStats`, `heroStackTiles`, `educationItems`, `trainingCourses`, `experiences`, `projects`, `skillCategories`, `blogPosts`) enforce explicit `visibility` (`"public"` or `"draft"`). Unauthenticated visitors may only read `"public"` items; authenticated verified admins (`infopersonal.wrok@gmail.com`, `shagor.cst@gmail.com`, or registered `/admins/{uid}`) may read and manage both `"public"` and `"draft"` items.
2. `siteSettings/{settingId}` contains strictly non-sensitive public portfolio copy, section visibility toggles (`showEducationSection`, `showTrainingSection`), resume metadata, and owner public display links (`settingId == "main"`). Only verified admins may create, update, or delete `siteSettings`.
3. `blogPosts/{postId}` allows verified admins full CRUD with strict schema + `request.time`. Public visitors may only update `views` (+1) and `likes` (+1 or -1, non-negative) on `"public"` posts while preserving all other fields and `updatedAt`.
4. `blogPosts/{postId}/comments/{commentId}` allows public visitors to read and `create` comments on `"public"` parent posts with `postId == postId` and `createdAt == request.time`, disallows updates, and restricts `delete` (and reading comments on `"draft"` posts) to verified admins.
5. `contactMessages/{messageId}` isolates visitor PII (`name`, `email`, `subject`, `message`). Public visitors may only `create` messages with `status == "unread"` and `createdAt == request.time`. Only verified admins may `get`, `list`, `update`, or `delete` messages.
6. `admins/{adminUid}` grants admin lookup. Users may read their own `/admins/{uid}` document only if verified; only existing verified admins may create, update, or delete `/admins/{adminUid}` entries.
7. Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json` (up to `750000` bytes for bounded data URLs where permitted), every array enforces `.size() <= MAX` and validates element types, and every document ID matches `^[a-zA-Z0-9_\-]+$`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated CMS mutation**: Unauthenticated user writes to `/projects/p1` or `/navItems/n1`.
2. **Unverified email admin spoof**: User with `email: "infopersonal.wrok@gmail.com"` and `email_verified: false` updates `/siteSettings/main`.
3. **Non-admin authenticated CMS write**: Verified user `other@example.com` creates a document in `/skillCategories/cat1`.
4. **Shadow field injection (Create)**: Admin creates `/navItems/n1` with extra ghost field `isAdmin: true`.
5. **Shadow field injection (Update)**: Admin updates `/projects/p1` modifying an unlisted key `secretFlag`.
6. **Blog post content tampering by visitor**: Unauthenticated visitor tries to change `title`, `mediaUrl`, or `excerpt` alongside `views` on `/blogPosts/post1`.
7. **Blog like/view inflation attack**: Visitor tries to set `views: 99999` (+99999 in one write) or negative `likes: -5`.
8. **PII scrape via `list` / `get`**: Unauthenticated or non-admin user reads `/contactMessages`.
9. **Forged message status on create**: Visitor creates `/contactMessages/msg1` with `status: "archived"`.
10. **Spoofed timestamp on create**: Visitor creates `/contactMessages/msg1` with a backdated `createdAt`.
11. **Oversized ID / Resource poisoning**: Caller attempts `get` or `create` with a 200-char or slash-injected document ID.
12. **Privilege escalation**: Signed-in non-admin user attempts to create `/admins/{theirUid}` with `role: "admin"`.
