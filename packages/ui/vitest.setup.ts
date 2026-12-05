import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// GEO-977: findBy/waitFor give up after 3s, not 1s. Under full-suite load (parallel lanes)
// a real condition can take over a second to land; the waits still end as soon as it does.
configure({ asyncUtilTimeout: 3000 });
