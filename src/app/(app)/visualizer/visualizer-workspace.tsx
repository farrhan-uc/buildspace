'use client';

/* eslint-disable @next/next/no-img-element -- User images are local blobs or in-memory provider previews. */
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowLeftRight, ArrowUpRight, Box, Copy, Download, Film, ImagePlus, LoaderCircle, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { getAuthPageHref } from '@/lib/tool-return';
import {
  imageLimit, imageTypes, promptLimit, ratios, styles, videoLimit,
  type GenerationOptions, type VisualizerError, type VisualizerRatio, type VisualizerStyle,
} from '@/lib/visualizer';
import { captureVideoFrame, downloadPng, historyLimit, makeThumbnail, prepareImage } from './visualizer-media';

type Reference = { file: File; name: string };
type RenderResult = { images: string[]; reference: Reference; options: GenerationOptions };
type Notice = { code: VisualizerError; retryAfter?: number };

const examplePrompts = [
  ['Modern living room, warm lighting', 'आधुनिक लिविंग रूम, गर्म रोशनी'],
  ['Exterior elevation, evening sunset', 'घर का बाहरी दृश्य, शाम की धूप'],
  ['Cafe interior with open kitchen focus', 'कैफ़े का इंटीरियर, खुली रसोई पर फ़ोकस'],
] as const;

const styleNames: Record<VisualizerStyle, readonly [string, string]> = {
  photorealistic: ['Photorealistic', 'फ़ोटो जैसा'], modern: ['Modern', 'आधुनिक'], minimal: ['Minimal', 'सादा'],
  luxury: ['Luxury', 'प्रीमियम'], day: ['Day', 'दिन'], night: ['Night', 'रात'],
};

function useObjectUrl(file: File | undefined) {
  const [asset, setAsset] = useState<{ file: File; url: string }>();
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAsset({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return file && asset?.file === file ? asset.url : undefined;
}

function frameTime(seconds: number) {
  const minute = Math.floor(seconds / 60);
  return minute + ':' + (seconds % 60).toFixed(1).padStart(4, '0');
}

async function requestVisualizer<T>(operation: 'suggest' | 'generate', form: FormData, signal: AbortSignal): Promise<T> {
  const response = await fetch('/api/visualizer/' + operation, { method: 'POST', body: form, signal });
  const payload = await response.json().catch(() => null);
  if (response.ok && payload) return payload as T;
  throw {
    code: payload?.error ?? (response.status === 413 ? 'size' : response.status === 429 ? 'rate_limit' : response.status === 504 ? 'timeout' : 'failed'),
    retryAfter: Number(response.headers.get('Retry-After')) || undefined,
  } satisfies Notice;
}

export function VisualizerWorkspace({ historyScope }: { historyScope: string }) {
  const { l, locale } = useLanguage();
  const [source, setSource] = useState<Reference>();
  const [video, setVideo] = useState<File>();
  const [duration, setDuration] = useState(0);
  const [frame, setFrame] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<'type' | 'image-size' | 'video-size' | 'decode' | 'video-decode'>();
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<VisualizerStyle>('photorealistic');
  const [aspectRatio, setAspectRatio] = useState<VisualizerRatio>('auto');
  const [variationCount, setVariationCount] = useState(1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionNotice, setSuggestionNotice] = useState<Notice>();
  const [suggestionAttempt, setSuggestionAttempt] = useState(0);
  const [result, setResult] = useState<RenderResult>();
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const [actionMessage, setActionMessage] = useState('');
  const [selected, setSelected] = useState(0);
  const [comparison, setComparison] = useState(50);
  const [history, setHistory] = useState<string[]>([]);
  const historyRef = useRef<string[]>([]);
  const generation = useRef<AbortController>();
  const preparation = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const videoElement = useRef<HTMLVideoElement>(null);
  const promptInput = useRef<HTMLTextAreaElement>(null);
  const sourceUrl = useObjectUrl(source?.file);
  const videoUrl = useObjectUrl(video);
  const beforeUrl = useObjectUrl(result?.reference.file);
  const storageKey = 'buildspace-visualizer-thumbnails-v1:' + historyScope;
  const afterUrl = result?.images[selected];

  useEffect(() => {
    const preparationCounter = preparation;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      historyRef.current = Array.isArray(saved) ? saved.filter((url): url is string =>
        typeof url === 'string' && url.startsWith('data:image/jpeg;base64,') && url.length < 60_000).slice(0, historyLimit) : [];
      setHistory(historyRef.current);
    } catch { /* History is optional when storage is unavailable. */ }
    return () => {
      generation.current?.abort();
      preparationCounter.current++;
    };
  }, [storageKey]);

  useEffect(() => {
    setSuggestions([]);
    setSuggestionNotice(undefined);
    if (!source) {
      setSuggesting(false);
      return;
    }
    const controller = new AbortController();
    const form = new FormData();
    form.set('image', source.file);
    form.set('locale', locale);
    setSuggesting(true);
    requestVisualizer<{ suggestions: string[] }>('suggest', form, controller.signal)
      .then(({ suggestions: values }) => { if (!controller.signal.aborted) setSuggestions(values); })
      .catch((error: Notice) => { if (!controller.signal.aborted) setSuggestionNotice(error); })
      .finally(() => { if (!controller.signal.aborted) setSuggesting(false); });
    return () => controller.abort();
  }, [source, locale, suggestionAttempt]);

  function saveHistory(next: string[]) {
    historyRef.current = next;
    setHistory(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* In-memory history still works. */ }
  }

  function cancelGeneration() {
    generation.current?.abort();
    generation.current = undefined;
    setRunning(false);
    setActionMessage(l('Generation canceled.', 'इमेज बनाना रद्द किया गया।'));
  }

  function acceptMedia(file?: File) {
    if (!file) return;
    const isVideo = ['video/mp4', 'video/quicktime'].includes(file.type) || /\.(mp4|mov)$/i.test(file.name);
    const isImage = imageTypes.some((mime) => mime === file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name));
    if (!isVideo && !isImage) { setMediaNotice('type'); return; }
    if (file.size > (isVideo ? videoLimit : imageLimit)) { setMediaNotice(isVideo ? 'video-size' : 'image-size'); return; }

    const attempt = ++preparation.current;
    if (generation.current) cancelGeneration();
    setActionMessage('');
    setMediaNotice(undefined);
    setNotice(undefined);
    setResult(undefined);
    setSource(undefined);
    setVideo(isVideo ? file : undefined);
    setDuration(0);
    setFrame(0);
    setSeeking(false);
    setPreparing(!isVideo);
    if (isVideo) return;

    void prepareImage(file).then((image) => {
      if (attempt === preparation.current) setSource({ file: image, name: file.name });
    }).catch(() => {
      if (attempt === preparation.current) setMediaNotice('decode');
    }).finally(() => {
      if (attempt === preparation.current) setPreparing(false);
    });
  }

  async function selectVideoFrame() {
    const clip = video;
    const element = videoElement.current;
    if (!clip || !element || seeking || !duration || preparing) return;
    const attempt = ++preparation.current;
    if (generation.current) cancelGeneration();
    setActionMessage('');
    setPreparing(true);
    setMediaNotice(undefined);
    try {
      const file = await captureVideoFrame(element);
      if (attempt === preparation.current) {
        setResult(undefined);
        setSource({ file, name: clip.name + ' · ' + frameTime(frame) });
      }
    } catch {
      if (attempt === preparation.current) setMediaNotice('video-decode');
    } finally {
      if (attempt === preparation.current) setPreparing(false);
    }
  }

  function applyPrompt(text: string, append: boolean) {
    setPrompt((previous) => (append && previous.trim() ? previous.trimEnd() + '\n' + text : text).slice(0, promptLimit));
    setNotice(undefined);
    promptInput.current?.focus();
  }

  async function generate(reference: Reference, options: GenerationOptions) {
    if (generation.current) return;
    if (!options.prompt.trim()) {
      setNotice({ code: 'prompt' });
      promptInput.current?.focus();
      return;
    }
    const controller = new AbortController();
    generation.current = controller;
    setRunning(true);
    setNotice(undefined);
    setActionMessage('');
    const form = new FormData();
    form.set('image', reference.file);
    form.set('prompt', options.prompt);
    form.set('style', options.style);
    form.set('aspectRatio', options.aspectRatio);
    form.set('n', String(options.n));

    try {
      const { images } = await requestVisualizer<{ images: string[] }>('generate', form, controller.signal);
      if (controller.signal.aborted) return;
      if (images.length !== options.n || !images.every((image) => image.startsWith('data:image/webp;base64,'))) throw { code: 'failed' };
      setResult({ images, reference, options });
      setSelected(0);
      setComparison(50);
      setActionMessage(l('Your images are ready.', 'आपकी इमेज तैयार हैं।'));
      const thumbnails = await Promise.allSettled(images.map(makeThumbnail));
      if (!controller.signal.aborted) {
        saveHistory([...thumbnails.flatMap((item) => item.status === 'fulfilled' ? [item.value] : []), ...historyRef.current].slice(0, historyLimit));
      }
    } catch (error) {
      if (!controller.signal.aborted) setNotice((error as Notice).code ? error as Notice : { code: 'failed' });
    } finally {
      if (generation.current === controller) {
        generation.current = undefined;
        setRunning(false);
      }
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (source) void generate(source, { prompt, style, aspectRatio, n: variationCount });
  }

  async function refine() {
    if (!afterUrl || preparing || running) return;
    const attempt = ++preparation.current;
    setPreparing(true);
    try {
      const blob = await (await fetch(afterUrl)).blob();
      const file = await prepareImage(new File([blob], 'buildspace-result.webp', { type: 'image/webp' }));
      if (attempt !== preparation.current) return;
      setVideo(undefined);
      setSource({ file, name: l('Generated result', 'तैयार इमेज') });
      setActionMessage(l('The selected result is now your reference. Update the prompt to refine it.', 'चुनी हुई इमेज अब रेफ़रेंस है। उसे बदलने के लिए अपना प्रॉम्प्ट लिखें।'));
      promptInput.current?.focus();
    } catch {
      if (attempt === preparation.current) setNotice({ code: 'image' });
    } finally {
      if (attempt === preparation.current) setPreparing(false);
    }
  }

  async function copyPrompt() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.options.prompt);
      setActionMessage(l('Prompt copied.', 'प्रॉम्प्ट कॉपी हो गया।'));
    } catch {
      setActionMessage(l('Clipboard access failed. You can select and copy the prompt from the box.', 'क्लिपबोर्ड उपलब्ध नहीं है। प्रॉम्प्ट बॉक्स से चुनकर कॉपी करें।'));
    }
  }

  function errorMessage(error: Notice) {
    const errorCopy: Record<VisualizerError, string> = {
      image: l('This image could not be read. Try a still JPG, PNG or WEBP.', 'यह इमेज पढ़ी नहीं जा सकी। JPG, PNG या WEBP आज़माएँ।'),
      size: l('The image is too large to send. Try a smaller image.', 'इमेज भेजने के लिए बहुत बड़ी है। छोटी इमेज आज़माएँ।'),
      prompt: l('Enter what you want to change. Use up to 1,200 characters.', 'बताएँ कि आप क्या बदलना चाहते हैं। अधिकतम 1,200 अक्षर लिखें।'),
      options: l('Check the style, aspect ratio and number of variations.', 'स्टाइल, आस्पेक्ट रेशियो और वेरिएशन की संख्या जाँचें।'),
      unsafe: l('This image or prompt could not be processed. Try an architecture image and a design-focused prompt.', 'इस इमेज या प्रॉम्प्ट पर काम नहीं हो सका। वास्तुकला की इमेज और डिज़ाइन से जुड़ा प्रॉम्प्ट आज़माएँ।'),
      rate_limit: error.retryAfter
        ? l('Usage limit reached. Try again in about ' + Math.ceil(error.retryAfter / 60) + ' min.', 'उपयोग सीमा पूरी हो गई है। लगभग ' + Math.ceil(error.retryAfter / 60) + ' मिनट में दोबारा कोशिश करें।')
        : l('The AI service is busy. Try again in a few minutes.', 'AI सेवा व्यस्त है। कुछ मिनट बाद फिर कोशिश करें।'),
      auth: l('Your session has ended. Sign in to continue.', 'आपका सत्र समाप्त हो गया है। जारी रखने के लिए साइन इन करें।'),
      setup: l('The AI provider is unavailable. Contact the site administrator.', 'AI सेवा उपलब्ध नहीं है। साइट एडमिन से संपर्क करें।'),
      timeout: l('The request took too long. Try again, or generate fewer variations.', 'इसमें अधिक समय लगा। फिर कोशिश करें या कम वेरिएशन बनाएं।'),
      failed: l('The AI request did not finish. Try again.', 'AI का काम पूरा नहीं हुआ। दोबारा कोशिश करें।'),
    };
    return errorCopy[error.code] ?? errorCopy.failed;
  }

  const mediaMessages = {
    type: l('Choose a JPG, PNG, WEBP, MP4 or MOV file.', 'JPG, PNG, WEBP, MP4 या MOV फ़ाइल चुनें।'),
    'image-size': l('Choose an image up to 10 MB.', '10 MB तक की इमेज चुनें।'),
    'video-size': l('Choose a video up to 50 MB.', '50 MB तक का वीडियो चुनें।'),
    decode: l('This image could not be opened. Try another file.', 'यह इमेज नहीं खुल सकी। दूसरी फ़ाइल आज़माएँ।'),
    'video-decode': l('This frame could not be opened. Try an H.264 MP4 or upload a still image.', 'यह फ़्रेम नहीं खुल सका। H.264 MP4 या स्थिर इमेज आज़माएँ।'),
  };

  return (
    <div className="buildspace-home ai-visualizer">
      <div className="home-container ai-visualizer-container">
        <header className="ai-visualizer-hero">
          <div>
            <p className="ai-visualizer-kicker">{l('AI Visualizer', 'AI विज़ुअलाइज़र')}</p>
            <h1>{l('See your space', 'अपनी जगह देखें')} <em>{l('come to life.', 'एक नए अंदाज़ में।')}</em></h1>
            <p>{l('Upload a site photo, plan or video frame and describe how you want it to look.', 'साइट की फ़ोटो, प्लान या वीडियो फ़्रेम डालें और बताएं कि उसे कैसा दिखाना है।')}</p>
            <Link className="home-text-link" href="/visualizer/3d"><Box size={17} aria-hidden="true" />{l('Open 3D project preview', '3D प्रोजेक्ट का पूर्वावलोकन')}<ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
          <div className="ai-visualizer-photo">
            <Image src="/images/buildspace/finishes.webp" alt="" fill sizes="(max-width: 720px) 90vw, 38vw" />
          </div>
        </header>

        <div className="ai-visualizer-workspace">
          <form className="ai-card ai-editor" aria-label={l('Set up your visualization', 'अपना दृश्य तैयार करें')} onSubmit={submit}>
            <section aria-labelledby="ai-upload-heading">
              <h2 id="ai-upload-heading">{l('Reference image', 'रेफ़रेंस इमेज')}</h2>
              <input ref={fileInput} type="file" hidden accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
                onChange={(event) => { acceptMedia(event.target.files?.[0]); event.target.value = ''; }} />
              <button type="button" className="ai-drop" data-active={dragging}
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => { event.preventDefault(); setDragging(false); acceptMedia(event.dataTransfer.files[0]); }}>
                <Upload aria-hidden="true" size={20} />
                <span><strong>{source || video ? l('Replace reference', 'रेफ़रेंस बदलें') : l('Drop a file or browse', 'फ़ाइल यहाँ डालें या चुनें')}</strong>
                  <small>{l('JPG, PNG, WEBP · 10 MB | MP4, MOV · 50 MB', 'JPG, PNG, WEBP · 10 MB | MP4, MOV · 50 MB')}</small></span>
              </button>
              {preparing && <p role="status" className="ai-inline-status">{l('Preparing your image…', 'इमेज तैयार हो रही है…')}</p>}
              {mediaNotice && <p role="alert" className="ai-notice">{mediaMessages[mediaNotice]}</p>}
              {videoUrl && <div className="ai-video">
                <video ref={videoElement} src={videoUrl} preload="auto" muted playsInline aria-label={l('Video frame preview', 'वीडियो फ़्रेम का पूर्वावलोकन')}
                  onLoadedMetadata={(event) => { const length = event.currentTarget.duration; setDuration(Number.isFinite(length) ? length : 0); }}
                  onSeeking={() => setSeeking(true)} onSeeked={() => setSeeking(false)}
                  onError={() => { setDuration(0); setMediaNotice('video-decode'); }} />
                {duration > 0 && <>
                  <label htmlFor="ai-frame">{l('Choose a video frame', 'वीडियो फ़्रेम चुनें')} <span>{frameTime(frame)} / {frameTime(duration)}</span></label>
                  <input id="ai-frame" type="range" min={0} max={duration} step={0.01} value={frame} onChange={(event) => {
                    const next = event.currentTarget.valueAsNumber;
                    if (videoElement.current) videoElement.current.currentTime = next;
                    setFrame(next);
                  }} />
                  <button type="button" className="ai-action" disabled={preparing || seeking} onClick={() => void selectVideoFrame()}><Film size={16} aria-hidden="true" />{l('Use this frame', 'यह फ़्रेम चुनें')}</button>
                </>}
              </div>}
              {source && sourceUrl && <div className="ai-reference">
                <img src={sourceUrl} alt={l('Selected reference', 'चुनी हुई रेफ़रेंस इमेज')} />
                <span dir="auto">{source.name}</span>
              </div>}
            </section>

            <section aria-labelledby="ai-prompt-heading">
              <h2 id="ai-prompt-heading"><label htmlFor="ai-prompt">{l('Aapko kya chahiye?', 'आपको क्या चाहिए?')}</label></h2>
              <textarea id="ai-prompt" ref={promptInput} value={prompt} maxLength={promptLimit} rows={3}
                aria-invalid={notice?.code === 'prompt' || undefined} aria-describedby={notice?.code === 'prompt' ? 'ai-prompt-error' : undefined}
                placeholder={l('Describe the lighting, materials or look you want…', 'बताएं कि रोशनी, सामग्री या लुक कैसा चाहिए…')}
                onChange={(event) => { setPrompt(event.target.value); setNotice(undefined); }} />
              <div className="ai-prompt-meta"><p>{l('Try an example', 'कोई उदाहरण चुनें')}</p><span>{prompt.length} / {promptLimit}</span></div>
              {notice?.code === 'prompt' && <p id="ai-prompt-error" className="ai-notice" role="alert">{errorMessage(notice)}</p>}
              <div className="ai-chips">{examplePrompts.map(([en, hi]) => <button key={en} type="button" onClick={() => applyPrompt(l(en, hi), false)}>{l(en, hi)}</button>)}</div>
            </section>

            {source && <section className="ai-suggestions" aria-labelledby="ai-suggest-heading">
              <h2 id="ai-suggest-heading"><Sparkles size={18} aria-hidden="true" />{l('AI suggestions', 'AI के सुझाव')}</h2>
              {suggesting && <p className="ai-inline-status" role="status">{l('Looking at your reference…', 'आपकी रेफ़रेंस इमेज देख रहे हैं…')}</p>}
              {suggestions.length > 0 && <div className="ai-chips">
                {suggestions.map((idea) => <button key={idea} type="button" onClick={() => applyPrompt(idea, true)}><span aria-hidden="true">+</span> {idea}</button>)}
              </div>}
              {suggestionNotice && <div className="ai-notice">
                <p role="status">{errorMessage(suggestionNotice)}</p>
                {['failed', 'timeout'].includes(suggestionNotice.code) && <button type="button" className="home-text-link" onClick={() => setSuggestionAttempt((value) => value + 1)}>{l('Retry suggestions', 'सुझाव फिर से लें')}</button>}
              </div>}
            </section>}

            <div className="ai-options">
              <div><label htmlFor="ai-style">{l('Style', 'स्टाइल')}</label><select id="ai-style" value={style} onChange={(event) => setStyle(event.target.value as VisualizerStyle)}>
                {styles.map((key) => <option key={key} value={key}>{l(...styleNames[key])}</option>)}</select></div>
              <div><label htmlFor="ai-ratio">{l('Aspect ratio', 'आस्पेक्ट रेशियो')}</label><select id="ai-ratio" value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value as VisualizerRatio)}>
                {ratios.map((ratio) => <option key={ratio} value={ratio}>{ratio === 'auto' ? l('Auto', 'अपने आप') : ratio}</option>)}</select></div>
              <div><label htmlFor="ai-variations">{l('Variations', 'वेरिएशन')}</label><select id="ai-variations" value={variationCount} onChange={(event) => setVariationCount(Number(event.target.value))}>
                {[1, 2, 3].map((count) => <option key={count}>{count}</option>)}</select></div>
            </div>
            <div className="ai-generate-actions">
              <button type="submit" className="home-button home-button-accent" disabled={!source || preparing || running}>
                {running ? <LoaderCircle className="ai-spinner" size={18} aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
                {running ? l('Generating…', 'इमेज बन रही है…') : l('Generate image', 'इमेज बनाएं')}
              </button>
              {running && <button type="button" className="ai-action" onClick={cancelGeneration}>{l('Cancel', 'रद्द करें')}</button>}
            </div>
            <p className="ai-privacy">{l('The AI provider processes your selected image or frame. BuildSpace keeps only history thumbnails in this browser.', 'AI सेवा आपकी चुनी हुई इमेज या फ़्रेम पर काम करती है। बिल्डस्पेस इस ब्राउज़र में सिर्फ़ छोटी प्रीव्यू इमेज रखता है।')}</p>
          </form>

          <section className="ai-card ai-results" aria-labelledby="ai-results-heading">
            <header><h2 id="ai-results-heading">{l('Result preview', 'नतीजे का प्रीव्यू')}</h2></header>
            {running ? <div className="ai-preview-state" role="status">
              <LoaderCircle className="ai-spinner" size={32} aria-hidden="true" />
              <strong>{l('Rendering your image', 'आपकी इमेज बन रही है')}</strong>
              <p>{l('Allow about 30–120 seconds. Multiple variations may take longer.', 'लगभग 30–120 सेकंड लग सकते हैं। कई वेरिएशन में अधिक समय लग सकता है।')}</p>
            </div> : result && afterUrl && beforeUrl ? <>
              <div className="ai-comparison" style={{ '--ai-split': comparison + '%' } as CSSProperties}>
                <img className="ai-after" src={afterUrl} alt={l('AI-edited result', 'AI से बनी इमेज')} />
                <img className="ai-before" src={beforeUrl} alt={l('Original reference', 'मूल रेफ़रेंस')} />
                <span className="ai-before-label">{l('Before', 'पहले')}</span><span className="ai-after-label">{l('After', 'बाद में')}</span>
                <span className="ai-comparison-divider" aria-hidden="true"><ArrowLeftRight size={17} /></span>
                <input type="range" min={0} max={100} value={comparison}
                  aria-label={l('Before and after comparison', 'पहले और बाद की तुलना')}
                  aria-valuetext={l(comparison + '% original', comparison + '% मूल इमेज')}
                  onChange={(event) => setComparison(event.target.valueAsNumber)} />
              </div>
              {result.images.length > 1 && <div className="ai-variations" role="group" aria-label={l('Generated variations', 'बने हुए वेरिएशन')}>
                {result.images.map((image, index) => <button key={index} type="button" aria-pressed={selected === index}
                  aria-label={l('Variation ' + (index + 1), 'वेरिएशन ' + (index + 1))}
                  onClick={() => { setSelected(index); setComparison(50); }}><img src={image} alt="" /></button>)}
              </div>}
              <div className="ai-result-actions">
                <button type="button" className="ai-action" onClick={() => void downloadPng(afterUrl, selected).catch(() => setActionMessage(l('Could not download the image.', 'इमेज डाउनलोड नहीं हो सकी।')))}><Download size={16} aria-hidden="true" />{l('Download PNG', 'PNG डाउनलोड करें')}</button>
                <button type="button" className="ai-action" disabled={preparing} onClick={() => void generate(result.reference, result.options)}><RotateCcw size={16} aria-hidden="true" />{l('Regenerate', 'फिर से बनाएं')}</button>
                <button type="button" className="ai-action" disabled={preparing} onClick={() => void refine()}><Sparkles size={16} aria-hidden="true" />{l('Refine with new prompt', 'नए प्रॉम्प्ट से सुधारें')}</button>
                <button type="button" className="ai-action" onClick={() => void copyPrompt()}><Copy size={16} aria-hidden="true" />{l('Copy prompt', 'प्रॉम्प्ट कॉपी करें')}</button>
              </div>
            </> : <div className="ai-preview-state">
              <ImagePlus size={31} aria-hidden="true" />
              <strong>{l('Your render will appear here', 'आपकी इमेज यहाँ दिखेगी')}</strong>
              <p>{l('Add a reference and prompt to compare the original image with your result.', 'मूल इमेज और नतीजे की तुलना करने के लिए रेफ़रेंस और प्रॉम्प्ट जोड़ें।')}</p>
            </div>}
            {notice && notice.code !== 'prompt' && <div className="ai-notice" role="alert"><p>{errorMessage(notice)}</p>
              {notice.code === 'auth' && <Link className="home-text-link" href={getAuthPageHref('/login', '/visualizer')}>{l('Sign in', 'साइन इन करें')}</Link>}</div>}
            {actionMessage && <p className="ai-inline-status" role="status">{actionMessage}</p>}
          </section>
        </div>

        <section className="ai-card ai-history" aria-labelledby="ai-history-heading">
          <div className="ai-history-heading"><h2 id="ai-history-heading">{l('Recent generations', 'हाल की इमेज')}</h2>
            {history.length > 0 && <button type="button" className="home-text-link" onClick={() => saveHistory([])}>{l('Clear history', 'हिस्ट्री हटाएं')}</button>}</div>
          {history.length ? <ul className="ai-history-list">{history.map((thumbnail, index) => <li key={index}><img src={thumbnail} loading="lazy" alt={l('Recent result ' + (index + 1), 'हाल की इमेज ' + (index + 1))} /></li>)}</ul>
            : <p>{l('Thumbnails from this browser will appear here.', 'इस ब्राउज़र में बनी इमेज के छोटे प्रीव्यू यहाँ दिखेंगे।')}</p>}
        </section>
      </div>
    </div>
  );
}
