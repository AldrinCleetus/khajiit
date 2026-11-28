import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createListing, uploadImageDataUrl } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Building2, Check, ImagePlus, X } from 'lucide-react';

export const Route = createFileRoute('/sell/home')({
  component: PostHomePage,
});

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function PostHomePage() {
  const navigate = useNavigate();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const [priceType, setPriceType] = useState<'SALE' | 'RENT'>('SALE');
  const [subcategory, setSubcategory] = useState('Apartment');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('');
  const [bhk, setBhk] = useState('2');
  const [bathrooms, setBathrooms] = useState('2');
  const [furnishing, setFurnishing] = useState('Semi-Furnished');
  const [carpetAreaSqFt, setCarpetAreaSqFt] = useState('');
  const [builtUpAreaSqFt, setBuiltUpAreaSqFt] = useState('');
  const [floorNo, setFloorNo] = useState('3');
  const [totalFloors, setTotalFloors] = useState('6');
  const [carParking, setCarParking] = useState(true);
  const [titleStatus, setTitleStatus] = useState('A-Khata');
  const [locationName, setLocationName] = useState('Indiranagar, Bengaluru');
  const [coords, setCoords] = useState<[number, number]>([12.9784, 77.6408]);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // @ts-expect-error leaflet icon override
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
      iconUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
      shadowUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    });

    const map = L.map(mapContainerRef.current, {
      center: coords,
      zoom: 14,
      zoomControl: false,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO &copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker(coords, { draggable: true }).addTo(map);
    marker.on('dragend', () => {
      const p = marker.getLatLng();
      setCoords([Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6))]);
    });
    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      setCoords([Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))]);
    });

    mapInstanceRef.current = map;
    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  const publishMutation = useMutation({
    mutationFn: () =>
      createListing({
        category: 'HOUSES_APARTMENTS',
        subcategory,
        title,
        description,
        price: Number(price),
        locationName,
        latitude: coords[0],
        longitude: coords[1],
        images: uploadedImages,
        propertyMeta: {
          priceType,
          securityDeposit: priceType === 'RENT' && securityDeposit ? Number(securityDeposit) : undefined,
          bhk,
          bathrooms: Number(bathrooms) || undefined,
          furnishing,
          carpetAreaSqFt: Number(carpetAreaSqFt) || undefined,
          builtUpAreaSqFt: Number(builtUpAreaSqFt) || undefined,
          floorNo: Number(floorNo) || 0,
          totalFloors: Number(totalFloors) || undefined,
          carParking,
          titleStatus,
        },
      }),
    onSuccess: (created) => {
      navigate({ to: '/listing/$listingId', params: { listingId: created.id } });
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setFormError(null);
    try {
      const urls = await Promise.all(
        files.map(async (file) => {
          const dataUrl = await readFileAsDataUrl(file);
          return uploadImageDataUrl(dataUrl, file.name);
        })
      );
      setUploadedImages((prev) => [...prev, ...urls]);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container py-8 max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
          <Building2 size={14} /> Houses & Apartments
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Post House or Apartment
        </h1>
        <p className="text-sm text-muted-foreground">
          List a residential home for Sale or Rent with verified specs and direct-owner contact protection.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFormError(null);
          if (!title.trim() || !price || !locationName.trim()) {
            setFormError('Title, Price/Rent, and Location are required.');
            return;
          }
          publishMutation.mutate();
        }}
        className="space-y-6"
      >
        <Card className="rounded-3xl border-border">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="inline-flex items-center p-1 rounded-full bg-muted border border-border">
                <button
                  type="button"
                  onClick={() => setPriceType('SALE')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    priceType === 'SALE' ? 'bg-accent text-white shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  For Sale
                </button>
                <button
                  type="button"
                  onClick={() => setPriceType('RENT')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    priceType === 'RENT' ? 'bg-accent text-white shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  For Rent
                </button>
              </div>

              <select
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="Apartment">Apartment</option>
                <option value="Independent House">Independent House</option>
                <option value="Independent Villa">Independent Villa</option>
                <option value="Builder Floor">Builder Floor</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="home-title">Listing Title</Label>
              <Input
                id="home-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 3 BHK Bright Corner Apartment in Indiranagar"
                className="rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="home-price">
                  {priceType === 'RENT' ? 'Monthly Rent (₹)' : 'Total Price (₹)'}
                </Label>
                <Input
                  id="home-price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={priceType === 'RENT' ? '38000' : '12500000'}
                  className="rounded-xl"
                />
              </div>

              {priceType === 'RENT' ? (
                <div className="space-y-1.5">
                  <Label htmlFor="home-deposit">Security Deposit (₹)</Label>
                  <Input
                    id="home-deposit"
                    type="number"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    placeholder="150000"
                    className="rounded-xl"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="home-title-status">Title Status</Label>
                  <select
                    id="home-title-status"
                    value={titleStatus}
                    onChange={(e) => setTitleStatus(e.target.value)}
                    className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="A-Khata">A-Khata</option>
                    <option value="Clear Title">Clear Title</option>
                    <option value="RERA Approved">RERA Approved</option>
                    <option value="B-Khata">B-Khata</option>
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="home-bhk">BHK</Label>
                <select
                  id="home-bhk"
                  value={bhk}
                  onChange={(e) => setBhk(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {['1', '2', '3', '4', '4+'].map((b) => (
                    <option key={b} value={b}>
                      {b} BHK
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="home-builtup">Built-up (sq.ft)</Label>
                <Input
                  id="home-builtup"
                  type="number"
                  value={builtUpAreaSqFt}
                  onChange={(e) => setBuiltUpAreaSqFt(e.target.value)}
                  placeholder="1450"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="home-carpet">Carpet (sq.ft)</Label>
                <Input
                  id="home-carpet"
                  type="number"
                  value={carpetAreaSqFt}
                  onChange={(e) => setCarpetAreaSqFt(e.target.value)}
                  placeholder="1150"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="home-furnishing">Furnishing</Label>
                <select
                  id="home-furnishing"
                  value={furnishing}
                  onChange={(e) => setFurnishing(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-2.5 text-xs"
                >
                  <option value="Furnished">Furnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Unfurnished">Unfurnished</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="home-bath">Bathrooms</Label>
                <Input
                  id="home-bath"
                  type="number"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 items-end">
              <div className="space-y-1.5">
                <Label htmlFor="home-floor">Floor No.</Label>
                <Input
                  id="home-floor"
                  type="number"
                  value={floorNo}
                  onChange={(e) => setFloorNo(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="home-total-floors">Total Floors</Label>
                <Input
                  id="home-total-floors"
                  type="number"
                  value={totalFloors}
                  onChange={(e) => setTotalFloors(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="flex items-center gap-2.5 h-10">
                <Switch checked={carParking} onCheckedChange={setCarParking} id="parking-switch" />
                <Label htmlFor="parking-switch">Covered Car Parking</Label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="home-desc">Description</Label>
              <Textarea
                id="home-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe natural light, ventilation, society amenities, metro proximity..."
                className="rounded-2xl"
              />
            </div>

            <div className="space-y-2">
              <Label>Property Photos</Label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-border hover:border-accent cursor-pointer text-xs font-semibold">
                  <ImagePlus size={15} />
                  {uploading ? 'Uploading...' : 'Upload Photos'}
                  <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
                </label>
                {uploadedImages.map((url) => (
                  <div key={url} className="relative w-20 h-16 rounded-xl overflow-hidden border border-border">
                    <img src={url} alt="Home upload" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setUploadedImages((prev) => prev.filter((u) => u !== url))}
                      className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location Pin Picker */}
        <Card className="rounded-3xl border-border">
          <CardContent className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="home-loc">Locality & City</Label>
              <Input
                id="home-loc"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="rounded-2xl overflow-hidden border border-border h-64">
              <div ref={mapContainerRef} className="w-full h-full z-0" />
            </div>
            <p className="text-xs text-muted-foreground">
              Click or drag pin to place the building location ({coords[0]}, {coords[1]})
            </p>
          </CardContent>
        </Card>

        {formError && (
          <div className="p-3 rounded-2xl bg-destructive/10 text-destructive text-sm font-medium">
            {formError}
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={publishMutation.isPending || uploading}
            className="rounded-full bg-accent hover:bg-accent/90 text-white font-bold px-8 gap-2"
          >
            <Check size={16} />
            {publishMutation.isPending ? 'Publishing...' : 'Publish Home Listing'}
          </Button>
        </div>
      </form>
    </div>
  );
}
