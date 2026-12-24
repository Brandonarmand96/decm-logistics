import { type PointerEvent, useEffect, useRef, useState } from "react";
import { api, type Job } from "../api";
import { submitSignOff } from "./signoffQueue";

/** Phone screen the driver hands to the receiver: /app/sign/:id */
export function SignOffPage({ id }: { id: number }) {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ expected: "", counted: "", damage: "", receiver: "" });
  const [photos, setPhotos] = useState<string[]>([]);
  const [place, setPlace] = useState<{ latitude: number; longitude: number } | null>(null);
  const [placeText, setPlaceText] = useState("");
  const [signed, setSigned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"sent" | "saved" | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  useEffect(() => { api<{ job: Job }>(`/jobs/${id}`).then((r) => setJob(r.job)).catch((e) => setError(e.message)); }, [id]);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - box.left) * e.currentTarget.width) / box.width, ((e.clientY - box.top) * e.currentTarget.height) / box.height] as const;
  };
  const start = (e: PointerEvent<HTMLCanvasElement>) => {
    const pen = e.currentTarget.getContext("2d")!;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    pen.lineWidth = 5;
    pen.lineCap = pen.lineJoin = "round";
    pen.strokeStyle = "#0C1730";
    pen.beginPath();
    pen.moveTo(...point(e));
  };
  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const pen = e.currentTarget.getContext("2d")!;
    pen.lineTo(...point(e));
    pen.stroke();
    setSigned(true);
    setError("");
  };
  const clear = () => {
    canvas.current?.getContext("2d")?.clearRect(0, 0, canvas.current.width, canvas.current.height);
    setSigned(false);
  };
  async function addPhoto(file?: File) {
    if (!file) return;
    try {
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
      const c = document.createElement("canvas");
      c.width = Math.round(image.width * scale);
      c.height = Math.round(image.height * scale);
      c.getContext("2d")!.drawImage(image, 0, 0, c.width, c.height);
      const photo = c.toDataURL("image/jpeg", 0.7);
      setPhotos((p) => [...p, photo].slice(0, 2));
    } catch {
      setError("That photo could not be read. Try taking it again.");
    }
  }
  const locate = () => {
    setPlaceText("Finding this location");
    if (!navigator.geolocation) return setPlaceText("This phone cannot share its location.");
    navigator.geolocation.getCurrentPosition(
      (p) => { setPlace({ latitude: p.coords.latitude, longitude: p.coords.longitude }); setPlaceText("Location saved"); },
      () => setPlaceText("Location not available. You can finish without it."),
      { timeout: 15000 },
    );
  };
  async function finish() {
    const expected = Number(form.expected), counted = Number(form.counted);
    if (!Number.isInteger(expected) || expected < 1 || form.counted === "" || !Number.isInteger(counted) || counted < 0) return setError("Enter how many packages were sent and how many were counted.");
    if (counted !== expected && !form.damage.trim()) return setError("The count is different. Add a note to say why.");
    if (form.receiver.trim().length < 2) return setError("Enter the name of the person receiving the goods.");
    if (!signed) return setError("The receiver still needs to sign.");
    setError("");
    setBusy(true);
    try {
      setDone(await submitSignOff({ jobId: id, reference: job!.reference, body: { expected, counted, damage: form.damage, receiver: form.receiver, place: job!.destination, ...place, signature: canvas.current!.toDataURL("image/png"), signed_at: new Date().toISOString(), photos } }));
      window.scrollTo(0, 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const input = (key: keyof typeof form, label: string, extra: object = {}) => <label>{label}<input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...extra} /></label>;
  return (
    <main className="sign">
      <header>
        <a href="/app">Back to shipments</a>
        {job && <p>{job.reference}, {job.client}, {job.destination}</p>}
        <h1>{done ? "Delivery completed" : "Sign for delivery"}</h1>
      </header>
      <div className="sign-body">
        {done && <><p role="status">{form.counted} of {form.expected} packages counted. Signed by {form.receiver}.</p><p>{done === "sent" ? "The client can see the record now." : "There is no signal, so this is saved on this phone. It is sent when you open the app with signal. Do not clear the browser."}</p></>}
        {!done && job && job.status !== "Delivered" && <p>{job.status === "Signed off" ? "This delivery has already been signed for." : "Mark this shipment as delivered first, then come back to this page."}</p>}
        {!done && job?.status === "Delivered" && (
          <>
            <div className="two">{input("expected", "Packages sent", { inputMode: "numeric" })}{input("counted", "Packages counted", { inputMode: "numeric" })}</div>
            {input("damage", "Damage or missing goods", { placeholder: "Leave empty if there is none", maxLength: 500 })}
            <div className="stack-s">
              <b>Photos</b>
              <div className="photo-row">
                {photos.map((p, i) => <div key={i}><img src={p} alt={`Delivery photo ${i + 1}`} /><button type="button" className="link" onClick={() => setPhotos(photos.filter((_, n) => n !== i))}>Remove photo {i + 1}</button></div>)}
                {photos.length < 2 && <label className="btn quiet file">Add a photo<input type="file" accept="image/*" capture="environment" onChange={(e) => { addPhoto(e.target.files?.[0]); e.target.value = ""; }} /></label>}
              </div>
            </div>
            <div className="row"><button type="button" className="btn quiet" onClick={locate}>Save location</button><span role="status">{placeText}</span></div>
            {input("receiver", "Received by", { maxLength: 120, autoComplete: "off" })}
            <div className="stack-s">
              <div className="row between"><b id="sig">Signature</b><button type="button" className="link" onClick={clear}>Clear</button></div>
              <canvas ref={canvas} width="700" height="240" aria-labelledby="sig" role="img" onPointerDown={start} onPointerMove={draw} onPointerUp={() => (drawing.current = false)} onPointerCancel={() => (drawing.current = false)} />
            </div>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {!done && job?.status === "Delivered" && <><button type="button" className="btn gold big" disabled={busy} onClick={finish}>{busy ? "Saving" : "Complete delivery"}</button><small>If there is no signal, this is saved on the phone and sent later.</small></>}
      </div>
    </main>
  );
}
