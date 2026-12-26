// Writes html into an element and keeps every node that is still right. A button
// replaced under a finger loses the tap, and a new picture flickers.
export function patch(element, html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  sync(element, template.content);
}
export function sync(old, fresh) {
  const wanted = [...fresh.childNodes];
  wanted.forEach((node, i) => {
    const here = old.childNodes[i];
    if (!here) old.appendChild(node);
    else if (here.nodeName !== node.nodeName) old.replaceChild(node, here);
    else if (!here.attributes) here.nodeValue !== node.nodeValue && (here.nodeValue = node.nodeValue);
    else {
      for (const { name } of [...here.attributes]) if (!node.hasAttribute(name)) here.removeAttribute(name);
      for (const { name, value } of [...node.attributes]) if (here.getAttribute(name) !== value) here.setAttribute(name, value);
      // What a custom element holds is its own.
      if (!here.nodeName.includes("-")) sync(here, node);
    }
  });
  while (old.childNodes.length > wanted.length) old.removeChild(old.lastChild);
}
