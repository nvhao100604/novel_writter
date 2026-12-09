import { bookshelves, bookshelfStatusEnum } from "./schemas/bookshelves.js";
import { chapters, chapterStatusEnum } from "./schemas/chapters.js";
import { novels, novelStatusEnum } from "./schemas/novels.js";
import { readingProgress } from "./schemas/reading-progress.js";
import { users } from "./schemas/users.js";
import { volumes } from "./schemas/volumes.js";

export {
    bookshelves,
    bookshelfStatusEnum,
    chapters,
    chapterStatusEnum,
    novels,
    novelStatusEnum,
    readingProgress,
    users,
    volumes,
};

export const schema = {
    users,
    novels,
    volumes,
    chapters,
    readingProgress,
    bookshelves,
    novelStatusEnum,
    chapterStatusEnum,
    bookshelfStatusEnum,
};