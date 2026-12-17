const base = '/owner-live2d/'
const host = document.getElementById('demo-host')
const cover = document.getElementById('demo-cover')
const start = document.getElementById('demo-start')
const hint = document.getElementById('demo-hint')
const bar = document.getElementById('demo-bar')
const dot = document.getElementById('demo-dot')
const status = document.getElementById('demo-status')
const fallback = document.getElementById('demo-fallback')

function setStatus(text, state) {
  status.textContent = text
  dot.className = `dot ${state}`
}

function loadCore() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `${base}vendor/live2dcubismcore.min.js`
    script.onload = resolve
    script.onerror = () => reject(new Error('Cubism Core unavailable'))
    document.head.append(script)
  })
}

async function boot() {
  start.disabled = true
  start.textContent = '加载中…'
  setStatus('加载内核', 'ok')
  try {
    await loadCore()
    const { Application, Texture, Live2DModel, MotionPriority, cubism4Ready } = await import(`${base}vendor/runtime.js`)
    await cubism4Ready()
    setStatus('加载模型', 'ok')
    hint.textContent = '正在载入 moc3 与 4096 贴图…'
    const [model, openTexture] = await Promise.all([
      Live2DModel.from(`${base}model/source_halfbody_layers.model3.json`, { autoUpdate: false, autoInteract: false }),
      Texture.fromURL(`${base}model/texture_open.png`),
    ])
    const app = new Application({
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      autoStart: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
    })
    app.view.style.cssText = 'display:block;width:100%;height:100%'
    host.appendChild(app.view)
    const modelWidth = model.width
    const modelHeight = model.height
    model.anchor.set(0.5, 0)
    app.stage.addChild(model)
    const fit = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      if (!width || !height)
        return
      app.renderer.resize(width, height)
      const portrait = height > width
      model.scale.set(Math.min(width / (modelWidth * (portrait ? 1.02 : 0.92)), height / (modelHeight * (portrait ? 0.62 : 0.52))))
      model.position.set(width / 2, height * 0.02)
    }
    const observer = new ResizeObserver(fit)
    observer.observe(host)
    fit()

    const closedTexture = model.textures[0]
    const mouthInput = document.getElementById('dm-mouth')
    const mouthValue = document.getElementById('dv-mouth')
    const angleInput = document.getElementById('dm-x')
    const angleValue = document.getElementById('dv-x')
    const followButton = document.getElementById('dm-follow')
    let followsPointer = true
    let manualAngle = null
    let talkTimer = 0
    let expression = ''

    model.internalModel.on('beforeModelUpdate', () => {
      const core = model.internalModel.coreModel
      // Both textures share the same mouth mesh. Preserve its visible geometry even when a motion rewrites the parameter.
      core.setParameterValueById('ParamMouthOpenY', 1)
      if (manualAngle !== null)
        core.setParameterValueById('ParamAngleX', manualAngle)
    })

    const setMouth = (value) => {
      model.textures[0] = value > 45 ? openTexture : closedTexture
      mouthInput.value = value
      mouthValue.textContent = value
    }
    const stopTalking = () => {
      window.clearTimeout(talkTimer)
      talkTimer = 0
    }
    const speak = () => {
      setMouth(Number(mouthInput.value) > 45 ? 0 : 100)
      talkTimer = window.setTimeout(speak, 110 + Math.random() * 130)
    }
    const focus = model.internalModel.focusController
    const setFollow = (enabled) => {
      followsPointer = enabled
      if (enabled) {
        manualAngle = null
        angleInput.value = 0
        angleValue.textContent = '0'
      }
      focus.focus(0, 0, true)
      followButton.classList.toggle('on', enabled)
      followButton.setAttribute('aria-pressed', String(enabled))
    }
    host.addEventListener('pointermove', (event) => {
      if (!followsPointer || event.pointerType === 'touch')
        return
      const box = host.getBoundingClientRect()
      const x = (event.clientX - box.left) / box.width * 2 - 1
      const y = (event.clientY - box.top) / box.height * 2 - 1
      // The motion still owns large head movements. Pointer follow adds a bounded gaze offset.
      focus.focus(x * 0.24, -y * 0.16)
    })
    host.addEventListener('pointerleave', () => focus.focus(0, 0))
    followButton.addEventListener('click', () => setFollow(!followsPointer))
    angleInput.addEventListener('input', () => {
      setFollow(false)
      manualAngle = Number(angleInput.value)
      angleValue.textContent = angleInput.value
    })
    mouthInput.addEventListener('input', () => {
      stopTalking()
      setMouth(Number(mouthInput.value))
    })
    const bindButtons = (selector, select) => {
      const buttons = [...bar.querySelectorAll(selector)]
      for (const button of buttons) {
        button.setAttribute('aria-pressed', 'false')
        button.addEventListener('click', () => {
          for (const item of buttons) {
            item.classList.toggle('on', item === button)
            item.setAttribute('aria-pressed', String(item === button))
          }
          select(button)
        })
      }
    }
    bindButtons('[data-expr]', (button) => {
      expression = button.dataset.expr
      if (expression)
        void model.expression(expression)
      else
        model.internalModel.motionManager.expressionManager?.resetExpression()
      stopTalking()
      setMouth(expression === '惊讶' ? 100 : 0)
    })
    bindButtons('[data-motion]', (button) => {
      const motion = button.dataset.motion
      stopTalking()
      void model.motion(motion, 0, MotionPriority.FORCE)
      if (motion === 'Talk')
        speak()
      else
        setMouth(expression === '惊讶' ? 100 : 0)
    })

    let last = performance.now()
    function render(now) {
      model.update(Math.min(50, now - last))
      app.render()
      last = now
      window.requestAnimationFrame(render)
    }
    window.requestAnimationFrame(render)
    setFollow(true)
    setMouth(0)
    bar.inert = false
    bar.style.opacity = '1'
    bar.style.pointerEvents = 'auto'
    cover.classList.add('hide')
    setStatus('运行中', 'ok')
  }
  catch (error) {
    console.error('[Live2D]', error)
    fallback.style.display = 'flex'
    cover.classList.add('hide')
    setStatus('加载失败', 'err')
  }
}

start.addEventListener('click', boot)
if (new URLSearchParams(window.location.search).get('autostart') === '1')
  void boot()
