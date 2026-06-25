/* @refresh reload */
import { render } from "solid-js/web";
import "./styles/reset.scss";
import "@fontsource/fredoka/400.css";
import "@fontsource/fredoka/500.css";
import "@fontsource/fredoka/600.css";
import "@fontsource/fredoka/700.css";
import "./styles/global.scss";
import "./styles/tokens.scss";
import App from "./App";

render(() => <App />, document.getElementById("root")!);
