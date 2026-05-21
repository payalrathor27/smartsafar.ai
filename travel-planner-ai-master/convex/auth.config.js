export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN ?? process.env.CUSTOM_DOMAIN,
      applicationID: "convex",
    },
  ],
};
