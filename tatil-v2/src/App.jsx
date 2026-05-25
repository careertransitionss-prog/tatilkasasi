import { useState, useEffect } from "react";

// ⚠️ Apps Script deploy linkini buraya yapıştır
const API_URL = "https://script.google.com/macros/s/AKfycbxexkkeyP9QpvcTDyU7QMFXU0vGmv2Qar8KERIA1xV8jHcEtmmPf37quxIOH99XLMrgIg/exec";

const CATEGORIES = [
  { id: "konaklama", label: "Konaklama", icon: "🏨" },
  { id: "ucak", label: "Uçak", icon: "✈️" },
  { id: "transfer", label: "Transfer", icon: "🚗" },
  { id: "yemek", label: "Yemek & İçecek", icon: "🍽️" },
  { id: "aktivite", label: "Aktivite", icon: "🌊" },
  { id: "alisveris", label: "Alışveriş", icon: "🛍️" },
  { id: "diger", label: "Diğer", icon: "💸" },
];

const PAYERS = ["Elif", "Murat", "Beraber"];

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [kur, setKur] = useState(38.5);
  const [editingKur, setEditingKur] = useState(false);
  const [nextId, setNextId] = useState(100);
  const [form, setForm] = useState({
    description: "", category: "yemek", amount: "",
    currency: "EUR", paidBy: "Elif", note: "",
  });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(API_URL);
      const json = await res.json();
      if (json.ok) {
        const parsed = json.data.map(r => ({
          id: r.id,
          description: r.description,
          category: r.category,
          amount: parseFloat(r.amount),
          currency: r.currency,
          paidBy: r.paidBy,
          note: r.note || "",
        }));
        setExpenses(parsed);
        if (parsed.length > 0) {
          setNextId(Math.max(...parsed.map(e => Number(e.id))) + 1);
        }
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const toEUR = (amt, cur) => {
    if (cur === "EUR") return amt;
    if (cur === "TRY") return amt / kur;
    return amt;
  };

  const total = expenses.reduce((s, e) => s + toEUR(e.amount, e.currency), 0);
  const elifPaid = expenses.filter(e => e.paidBy === "Elif").reduce((s, e) => s + toEUR(e.amount, e.currency), 0);
  const muratPaid = expenses.filter(e => e.paidBy === "Murat").reduce((s, e) => s + toEUR(e.amount, e.currency), 0);
  const beraberPaid = expenses.filter(e => e.paidBy === "Beraber").reduce((s, e) => s + toEUR(e.amount, e.currency), 0);
  const half = total / 2;
  const elifNet = elifPaid + beraberPaid / 2;
  const balance = elifNet - half;

  const fmt = (n) => "€" + Math.round(n).toLocaleString("tr-TR");
  const getCat = (id) => CATEGORIES.find(c => c.id === id) || CATEGORIES[6];

  const handleAdd = async () => {
    if (!form.description || !form.amount) return;
    const newExp = { ...form, id: nextId, amount: parseFloat(form.amount) };
    setSaving(true);
    try {
      await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "add", ...newExp }),
      });
      setExpenses([...expenses, newExp]);
      setNextId(nextId + 1);
      setForm({ description: "", category: "yemek", amount: "", currency: "EUR", paidBy: "Elif", note: "" });
      setShowForm(false);
    } catch (err) { console.error(err); }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    setSaving(true);
    try {
      await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "delete", id }),
      });
      setExpenses(expenses.filter(e => e.id !== id));
    } catch (err) { console.error(err); }
    setSaving(false);
  };

  const inputStyle = {
    width: "100%", boxSizing: "border-box",
    background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: 8, color: "#e8dcc8", padding: "10px 12px", fontSize: 14,
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0f2027 0%, #1a3a4a 50%, #0f2027 100%)",
      fontFamily: "Georgia, serif",
      padding: "24px 16px",
      color: "#e8dcc8",
      maxWidth: 480,
      margin: "0 auto",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 32, marginBottom: 4 }}>🌊</div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#f0e6c8" }}>Tatil Kasası</h1>
        <p style={{ margin: "6px 0 0", fontSize: 12, color: "#8fb3c8", letterSpacing: "0.08em" }}>
          ELEIA · 26 TEM – 1 AĞU 2026
        </p>
        <button onClick={fetchData} style={{
          marginTop: 8, background: "none", border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: 6, color: "#8fb3c8", fontSize: 11, padding: "4px 10px", cursor: "pointer",
        }}>↻ Yenile</button>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", color: "#8fb3c8", padding: 40 }}>Yükleniyor...</div>
      ) : (
        <>
          {/* Özet kartlar */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            {[
              { label: "Toplam", val: fmt(total), sub: "₺" + Math.round(total * kur).toLocaleString("tr-TR"), color: "#c8a86b" },
              { label: "Kişi Başı", val: fmt(half), sub: "eşit bölüşüm", color: "#8ec8b0" },
            ].map(c => (
              <div key={c.label} style={{ background: "rgba(255,255,255,0.06)", borderRadius: 12, padding: "14px 12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                <div style={{ fontSize: 10, color: "#8fb3c8", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>{c.label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: c.color }}>{c.val}</div>
                <div style={{ fontSize: 10, color: "#6a90a0", marginTop: 2 }}>{c.sub}</div>
              </div>
            ))}
          </div>

          {/* Ödeme özeti */}
          <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: 14, marginBottom: 16, border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ fontSize: 10, color: "#8fb3c8", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Ödeme Özeti</div>
            {[
              { name: "Elif", paid: elifPaid },
              { name: "Murat", paid: muratPaid },
              { name: "Beraber", paid: beraberPaid },
            ].map(p => (
              <div key={p.name} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 14 }}>
                <span>{p.name}</span>
                <span style={{ fontWeight: 600, color: "#f0e6c8" }}>{fmt(p.paid)}</span>
              </div>
            ))}
            <div style={{
              marginTop: 10, borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 10,
              borderRadius: 8, padding: "10px 12px",
              background: Math.abs(balance) < 0.5 ? "rgba(255,255,255,0.05)" : balance > 0 ? "rgba(200,140,80,0.15)" : "rgba(100,180,140,0.15)",
              fontSize: 13,
            }}>
              {Math.abs(balance) < 0.5
                ? "✅ Hesap eşit!"
                : balance > 0
                ? `💬 Murat, Elif'e ${fmt(balance)} borçlu`
                : `💬 Elif, Murat'a ${fmt(Math.abs(balance))} borçlu`}
            </div>
          </div>

          {/* Kur */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, fontSize: 12, color: "#6a90a0" }}>
            <span>EUR/TRY kuru:</span>
            {editingKur
              ? <input type="number" value={kur} autoFocus
                  onChange={e => setKur(parseFloat(e.target.value) || 38.5)}
                  onBlur={() => setEditingKur(false)}
                  style={{ width: 70, background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 6, color: "#e8dcc8", padding: "2px 6px", fontSize: 12 }} />
              : <span onClick={() => setEditingKur(true)} style={{ color: "#8fb3c8", textDecoration: "underline dotted", cursor: "pointer" }}>{kur} ₺</span>
            }
          </div>

          {/* Harcama listesi */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 10, color: "#8fb3c8", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>
              Harcamalar {saving && <span style={{ color: "#c8a86b" }}>· kaydediliyor...</span>}
            </div>
            {expenses.length === 0 && (
              <div style={{ textAlign: "center", color: "#4a7080", padding: "20px 0", fontSize: 13 }}>Henüz harcama yok</div>
            )}
            {expenses.map(exp => (
              <div key={exp.id} style={{ background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: 14, marginBottom: 10, border: "1px solid rgba(255,255,255,0.07)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ flex: 1, paddingRight: 10 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#f0e6c8", lineHeight: 1.4 }}>
                      {getCat(exp.category).icon} {exp.description}
                    </div>
                    {exp.note ? <div style={{ fontSize: 11, color: "#6a90a0", marginTop: 3 }}>{exp.note}</div> : null}
                    <div style={{ fontSize: 11, color: "#8fb3c8", marginTop: 6 }}>
                      <span style={{
                        background: exp.paidBy === "Elif" ? "rgba(200,140,80,0.3)" : exp.paidBy === "Murat" ? "rgba(100,180,140,0.3)" : "rgba(150,150,200,0.3)",
                        borderRadius: 4, padding: "2px 7px",
                      }}>{exp.paidBy}</span>
                      <span style={{ marginLeft: 8 }}>{getCat(exp.category).label}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 17, fontWeight: 700, color: "#c8a86b" }}>{fmt(toEUR(exp.amount, exp.currency))}</div>
                    {exp.currency !== "EUR" && <div style={{ fontSize: 10, color: "#6a90a0" }}>{exp.currency === "TRY" ? "₺" : "$"}{exp.amount}</div>}
                    <button onClick={() => handleDelete(exp.id)}
                      style={{ background: "none", border: "none", color: "#5a7080", cursor: "pointer", fontSize: 11, marginTop: 4, padding: 0 }}>sil</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Form */}
          {!showForm
            ? <button onClick={() => setShowForm(true)} style={{
                width: "100%", padding: 14, borderRadius: 12,
                background: "rgba(200,140,80,0.2)", border: "1px dashed rgba(200,140,80,0.5)",
                color: "#c8a86b", fontSize: 15, cursor: "pointer",
              }}>+ Harcama Ekle</button>
            : <div style={{ background: "rgba(255,255,255,0.07)", borderRadius: 14, padding: 18, border: "1px solid rgba(255,255,255,0.12)" }}>
                <div style={{ fontSize: 12, color: "#8fb3c8", marginBottom: 14, letterSpacing: "0.06em" }}>YENİ HARCAMA</div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: "#6a90a0", marginBottom: 4 }}>Açıklama</div>
                  <input type="text" placeholder="örn. Akropolis turu" value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })} style={inputStyle} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: "#6a90a0", marginBottom: 4 }}>Tutar</div>
                  <input type="number" placeholder="0" value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })} style={inputStyle} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#6a90a0", marginBottom: 4 }}>Para Birimi</div>
                    <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}
                      style={{ ...inputStyle, padding: "10px 8px" }}>
                      {["EUR", "TRY", "USD"].map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "#6a90a0", marginBottom: 4 }}>Ödeyen</div>
                    <select value={form.paidBy} onChange={e => setForm({ ...form, paidBy: e.target.value })}
                      style={{ ...inputStyle, padding: "10px 8px" }}>
                      {PAYERS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: "#6a90a0", marginBottom: 6 }}>Kategori</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(c => (
                      <button key={c.id} onClick={() => setForm({ ...form, category: c.id })} style={{
                        padding: "6px 10px", borderRadius: 8, border: "1px solid",
                        borderColor: form.category === c.id ? "#c8a86b" : "rgba(255,255,255,0.15)",
                        background: form.category === c.id ? "rgba(200,140,80,0.25)" : "rgba(255,255,255,0.05)",
                        color: form.category === c.id ? "#c8a86b" : "#8fb3c8",
                        fontSize: 12, cursor: "pointer",
                      }}>{c.icon} {c.label}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 11, color: "#6a90a0", marginBottom: 4 }}>Not (opsiyonel)</div>
                  <input placeholder="bilet no, restoran adı..." value={form.note}
                    onChange={e => setForm({ ...form, note: e.target.value })} style={{ ...inputStyle, fontSize: 13 }} />
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={handleAdd} disabled={saving} style={{
                    flex: 1, padding: 12, borderRadius: 10,
                    background: saving ? "rgba(200,140,80,0.4)" : "linear-gradient(135deg, #c8a86b, #a87840)",
                    border: "none", color: "#1a1a1a", fontWeight: 700, fontSize: 14, cursor: saving ? "wait" : "pointer",
                  }}>{saving ? "Kaydediliyor..." : "Ekle"}</button>
                  <button onClick={() => setShowForm(false)} style={{
                    padding: "12px 18px", borderRadius: 10,
                    background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
                    color: "#8fb3c8", fontSize: 14, cursor: "pointer",
                  }}>İptal</button>
                </div>
              </div>
          }
        </>
      )}

      <div style={{ textAlign: "center", marginTop: 28, fontSize: 11, color: "#3a5a6a" }}>
        Yunanistan tatili · Elif & Murat
      </div>
    </div>
  );
}
