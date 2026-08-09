"use client";

import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  EMOJI_OPTIONS,
  PRESETS,
  uid,
  type MerchantData,
  type ResourceItem,
  type ScaleOption,
  SCALE_OPTIONS,
} from "@/lib/merchant-data";
import { Plus, Trash2, GripVertical, Calendar, Clock, Sparkles, ScrollText, LayoutGrid, ZoomIn, Copy, Trash, Upload, X } from "lucide-react";

type Props = {
  data: MerchantData;
  onChange: (next: MerchantData) => void;
  scale: ScaleOption;
  onScaleChange: (s: ScaleOption) => void;
  saved: boolean;
};

export function EditorPanel({ data, onChange, scale, onScaleChange, saved }: Props) {
  const set = (patch: Partial<MerchantData>) => onChange({ ...data, ...patch });

  const applyPreset = (presetId: string) => {
    const p = PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    set({ resources: p.build() });
  };

  const updateRes = (id: string, patch: Partial<ResourceItem>) =>
    set({ resources: data.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)) });

  const addRes = () =>
    set({
      resources: [
        ...data.resources,
        {
          id: uid(),
          category: `资源${chineseNum(data.resources.length + 1)}`,
          name: "新物品",
          quantity: "100",
          unit: "个",
          icon: "🪙",
          iconType: "emoji" as const,
        },
      ],
    });

  const removeRes = (id: string) =>
    set({ resources: data.resources.filter((r) => r.id !== id) });

  const moveRes = (id: string, dir: -1 | 1) => {
    const idx = data.resources.findIndex((r) => r.id === id);
    if (idx < 0) return;
    const ni = idx + dir;
    if (ni < 0 || ni >= data.resources.length) return;
    const arr = [...data.resources];
    [arr[idx], arr[ni]] = [arr[ni], arr[idx]];
    set({ resources: arr });
  };

  return (
    <div className="mc-editor p-5 md:p-6">
      {/* 资源模板预设 */}
      <section className="grid gap-3 mb-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#6b3f12]">
            <LayoutGrid className="w-4 h-4" />
            <h3 className="text-sm font-bold tracking-wider">资源模板</h3>
            <span className="text-[10px] text-[#a8842f]">一键加载</span>
          </div>
          {saved && (
            <span className="mc-save-badge">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6b8e23]" />
              已自动保存
            </span>
          )}
        </div>
        <div className="mc-preset-grid">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="mc-preset-card"
              onClick={() => applyPreset(p.id)}
              title={p.desc}
            >
              <span className="mc-preset-emoji">{p.emoji}</span>
              <div className="mc-preset-name">{p.name}</div>
              <div className="mc-preset-desc">{p.desc}</div>
            </button>
          ))}
        </div>
      </section>

      <Separator className="my-5 bg-[#d8c79a]" />

      {/* 基本信息 */}
      <section className="grid gap-4">
        <div className="flex items-center gap-2 text-[#6b3f12]">
          <Sparkles className="w-4 h-4" />
          <h3 className="text-sm font-bold tracking-wider">基础信息</h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label className="text-xs text-[#8b6914]">品牌名</Label>
            <Input
              value={data.brand}
              onChange={(e) => set({ brand: e.target.value })}
              className="bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
            />
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs text-[#8b6914]">面板标题</Label>
            <Input
              value={data.panelTitle}
              onChange={(e) => set({ panelTitle: e.target.value })}
              className="bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
            />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label className="text-xs text-[#8b6914] flex items-center gap-1">
            <ScrollText className="w-3 h-3" /> 主标题
          </Label>
          <Input
            value={data.title}
            onChange={(e) => set({ title: e.target.value })}
            className="bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
          />
        </div>

        <div className="grid gap-1.5">
          <Label className="text-xs text-[#8b6914] flex items-center gap-1">
            <Calendar className="w-3 h-3" /> 日期文本
          </Label>
          <Input
            value={data.dateLabel}
            onChange={(e) => set({ dateLabel: e.target.value })}
            placeholder="例如：2026年8月8日 · 周六"
            className="bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label className="text-xs text-[#8b6914] flex items-center gap-1">
              <Clock className="w-3 h-3" /> 开始时间
            </Label>
            <Input
              value={data.timeStart}
              onChange={(e) => set({ timeStart: e.target.value })}
              placeholder="08:00"
              className="bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
            />
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs text-[#8b6914] flex items-center gap-1">
              <Clock className="w-3 h-3" /> 结束时间
            </Label>
            <Input
              value={data.timeEnd}
              onChange={(e) => set({ timeEnd: e.target.value })}
              placeholder="20:00"
              className="bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
            />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label className="text-xs text-[#8b6914]">反馈区提示语</Label>
          <Input
            value={data.feedbackText}
            onChange={(e) => set({ feedbackText: e.target.value })}
            className="bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
          />
        </div>
      </section>

      <Separator className="my-5 bg-[#d8c79a]" />

      {/* 资源列表 */}
      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#6b3f12]">
            <ScrollText className="w-4 h-4" />
            <h3 className="text-sm font-bold tracking-wider">资源列表</h3>
            <span className="text-xs text-[#a8842f]">({data.resources.length})</span>
          </div>
          <Button
            size="sm"
            onClick={addRes}
            className="bg-[#d4af37] hover:bg-[#a8842f] text-[#3a2a1a] border border-[#6b5219] h-8"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> 添加
          </Button>
        </div>

        <div className="mc-scroll grid gap-3 max-h-[420px] overflow-y-auto pr-1">
          {data.resources.map((r, idx) => (
            <div
              key={r.id}
              className="rounded-xl border border-[#d8c79a] bg-white/70 p-3 grid gap-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[#8b6914]">
                  <GripVertical className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold">第 {idx + 1} 项</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-[#8b6914] hover:bg-[#fbe9a8]"
                    onClick={() => moveRes(r.id, -1)}
                    disabled={idx === 0}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-[#8b6914] hover:bg-[#fbe9a8]"
                    onClick={() => moveRes(r.id, 1)}
                    disabled={idx === data.resources.length - 1}
                  >
                    ↓
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-[#8b3a1a] hover:bg-red-50"
                    onClick={() => removeRes(r.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="grid gap-1">
                  <Label className="text-[10px] text-[#8b6914]">分类</Label>
                  <Input
                    value={r.category}
                    onChange={(e) => updateRes(r.id, { category: e.target.value })}
                    className="h-8 text-sm bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-[10px] text-[#8b6914]">物品名</Label>
                  <Input
                    value={r.name}
                    onChange={(e) => updateRes(r.id, { name: e.target.value })}
                    className="h-8 text-sm bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-[10px] text-[#8b6914]">数量</Label>
                  <Input
                    value={r.quantity}
                    onChange={(e) => updateRes(r.id, { quantity: e.target.value })}
                    className="h-8 text-sm bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-[10px] text-[#8b6914]">单位</Label>
                  <Input
                    value={r.unit}
                    onChange={(e) => updateRes(r.id, { unit: e.target.value })}
                    className="h-8 text-sm bg-white/80 border-[#d8c79a] focus-visible:ring-[#d4af37]"
                  />
                </div>
              </div>

              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] text-[#8b6914]">图标</Label>
                  <div className="flex items-center gap-1.5">
                    {/* 当前图标预览 */}
                    <div className="mc-icon-preview">
                      {r.iconType === "image" && r.iconImage ? (
                        <img src={r.iconImage} alt="" />
                      ) : (
                        <span>{r.icon}</span>
                      )}
                    </div>
                    {/* 上传图片按钮 */}
                    <label className="mc-upload-btn">
                      <Upload className="w-3 h-3 mr-1" />
                      上传图片
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 2 * 1024 * 1024) {
                            toast.error("图片不能超过 2MB，请压缩后再上传");
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = () => {
                            updateRes(r.id, {
                              iconType: "image",
                              iconImage: reader.result as string,
                            });
                          };
                          reader.readAsDataURL(file);
                          // 清空 input 以便重复选择同一文件
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {/* 切换回 emoji */}
                    {r.iconType === "image" && (
                      <button
                        type="button"
                        className="mc-clear-img-btn"
                        onClick={() =>
                          updateRes(r.id, { iconType: "emoji", iconImage: undefined })
                        }
                        title="改用 emoji"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                {/* emoji 选择 */}
                <div className="flex flex-wrap gap-1.5">
                  {EMOJI_OPTIONS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      className={`mc-emoji-btn${r.iconType === "emoji" && r.icon === em ? " active" : ""}`}
                      onClick={() => updateRes(r.id, { icon: em, iconType: "emoji", iconImage: undefined })}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 批量操作 */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs border-[#d8c79a] text-[#6b3f12] hover:bg-[#fbe9a8] bg-white/60"
            onClick={() => {
              const first = data.resources[0];
              if (!first) return;
              set({
                resources: [
                  ...data.resources,
                  { ...first, id: uid(), name: first.name + "·副本" },
                ],
              });
            }}
            disabled={data.resources.length === 0}
          >
            <Copy className="w-3 h-3 mr-1" /> 复制末项
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs border-[#d8c79a] text-[#8b3a1a] hover:bg-red-50 bg-white/60"
            onClick={() => set({ resources: [] })}
            disabled={data.resources.length === 0}
          >
            <Trash className="w-3 h-3 mr-1" /> 清空全部
          </Button>
        </div>
      </section>

      <Separator className="my-5 bg-[#d8c79a]" />

      {/* 卡片缩放 */}
      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#6b3f12]">
            <ZoomIn className="w-4 h-4" />
            <h3 className="text-sm font-bold tracking-wider">卡片缩放</h3>
          </div>
          <span className="text-[10px] text-[#a8842f]">预览大小（导出尺寸不变）</span>
        </div>
        <div className="flex justify-center">
          <div className="mc-scale-group">
            {SCALE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`mc-scale-btn${scale === opt.value ? " active" : ""}`}
                onClick={() => onScaleChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function chineseNum(n: number): string {
  const map = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  if (n <= 10) return map[n];
  if (n < 20) return "十" + map[n - 10];
  return String(n);
}
