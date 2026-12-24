import * as t from "./typen.js";
import * as m from "./messen.js";
import * as b from "./bilanz.js";
import * as g from "./gaerten.js";
window.__app = { t, m, b, g };
window.__plan = () => import("./plan.js");
