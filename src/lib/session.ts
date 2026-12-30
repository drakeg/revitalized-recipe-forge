/** Who is signed in. The session itself is a cookie that scripts can't read. */
export type Session = { user: { id: string; email: string } };
