/** True on any server that other people can reach. `NOLETTER_LOCAL=1` turns it off for a production build on your own machine. */
export const onHost = () => Boolean(process.env.VERCEL) || (process.env.NODE_ENV === "production" && process.env.NOLETTER_LOCAL !== "1");
