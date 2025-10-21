// ==UserScript==
// @name         Loading complete - FlyWire
// @namespace    http://tampermonkey.net/
// @version      2025-10-21
// @author       Krzysztof Kruk + ChatGPT
// @description  Turn Dock green when loading is complete
// @match        https://ngl.flywire.ai/*
// @match        https://edit.flywire.ai/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=cave-explorer.org
// @grant        none
// ==/UserScript==

;(async function() {
  'use strict'

  const style = document.createElement('style')
  style.textContent = `
    @keyframes pulse-bg {
      0% { background-color: #1e1e1e }
      50% { background-color: #dddddd }
      100% { background-color: #016b14cc }
    }

    .pulse-bg { animation: pulse-bg 0.2s ease-out forwards }
    .not-complete { background-color: #ff000077 !important }
  `
  document.head.appendChild(style)

  // Helper: wait until an element (or elements) matching selector/condition exist
  function waitForElement(checkFn) {
    return new Promise(resolve => {
      const check = () => {
        const el = checkFn()
        if (el) resolve(el)
        else requestAnimationFrame(check)
      }
      check()
    })
  }

  // Wait for indicator and Neuroglancer UI to be ready
  const indicator = await waitForElement(() => document.getElementById('kk-dock'))
  const targetClass = 'neuroglancer-render-scale-widget-prompt'

  const secondElement = await waitForElement(() => {
    const els = document.getElementsByClassName(targetClass)
    return els.length >= 2 ? els[1] : null
  })

  observeText(secondElement)

  function observeText(elRoot) {
    const textEl = Array.from(document.getElementsByClassName(targetClass))
      .filter(e => e.textContent === 'Resolution (mesh)')[0]
      ?.nextElementSibling?.nextElementSibling?.children[1]

    if (!textEl) return

    const textObserver = new MutationObserver(() => {
      if (!document.body.contains(elRoot)) {
        textObserver.disconnect()
        waitForElement(() => {
          const els = document.getElementsByClassName(targetClass)
          return els.length >= 2 ? els[1] : null
        }).then(observeText)
        return
      }

      const parts = textEl.textContent.split('/')
      if (parts.length === 2) {
        const [n, m] = parts.map(Number)
        indicator.style.backgroundColor = n === m ? '#016b14cc' : '#ff000077'
      }
    })

    textObserver.observe(textEl, { childList: true, characterData: true, subtree: true })
  }
})()
