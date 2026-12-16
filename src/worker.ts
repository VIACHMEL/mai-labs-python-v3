import { calculate } from "./math";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: calculate(data) });
  } catch (e) {
    self.postMessage({ error: String(e) });
  }
};
