// Ready as soon as it answers. It must not depend on the bff: when the bff is away, this service still has a page that
// says so, and taking every instance out of the load balancer would replace that page with a bare 502.
export { GET } from '../healthz/route.ts';
