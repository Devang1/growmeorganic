import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { DataTable } from "primereact/datatable";
import type { DataTablePageEvent } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { InputNumber } from "primereact/inputnumber";
import { OverlayPanel } from "primereact/overlaypanel";
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "primeflex/primeflex.css";

interface Data {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;}
interface Api {
  data: Data[];
  pagination: { total: number; total_pages: number };}
const App: React.FC = () => {
  const [artData, setData] = useState<Data[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectionLoading, setSelectionLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(0);
  const [selectedRows, setSelectedRows] = useState<Record<number, Data>>({});
  const [rows, setRows] = useState<number>(0);
  const op = useRef<OverlayPanel>(null);
  const fetchData = async (pageNumber: number = 1) => {
    setLoading(true);
    const res = await axios.get<Api>(
        `https://api.artic.edu/api/v1/artworks?page=${pageNumber}`);
      setData(res.data.data);
      setTotalRecords(res.data.pagination.total);
      setTotalPages(res.data.pagination.total_pages);
      setLoading(false);
  };
  useEffect(() => {
    fetchData(1);}, []);
  const onPageChange = (e: DataTablePageEvent) => {
    const newPage = e.page ?? 0;
    setPage(newPage);
    fetchData(newPage + 1);
  };
  const onSelectionChange = (e: { value: Data[] }) => {
    const currentIds = artData.map((a) => a.id);
    const updated: Record<number, Data> = { ...selectedRows };
    currentIds.forEach((id) => {
      delete updated[id]});
    e.value.forEach((item) => {
      updated[item.id] = item;});
    setSelectedRows(updated);
  };
  const current = artData.filter((a) => selectedRows[a.id]);
  const fetchPageData = async (pageNum: number): Promise<Data[]> => {
    const res = await axios.get<Api>(`https://api.artic.edu/api/v1/artworks?page=${pageNum}`);
      return res.data.data;
  };
  const handleSelectRows = async () => {
    if (rows <= 0) return;
    setSelectionLoading(true);
    const newSelection: Record<number, Data> = { ...selectedRows };
    let remainingToSelect = rows;
    let currentPage = 1;
    let pageData = artData;
      while (remainingToSelect > 0 && currentPage <= totalPages) {
        if (currentPage > 1) {
          pageData = await fetchPageData(currentPage);
        }
        for (let i = 0; i < pageData.length && remainingToSelect > 0; i++) {
          const artData = pageData[i];
          if (!newSelection[artData.id]) {
            newSelection[artData.id] = artData;
            remainingToSelect--;
          }
        }
        currentPage++;
      }
      setSelectedRows(newSelection);
      const currentSel = pageData.some(artData => newSelection[artData.id]);
      if (currentSel && currentPage - 1 !== page + 1) {
        const lastSel = Math.min(currentPage - 1, totalPages);
        setPage(lastSel - 1);
        fetchData(lastSel);
      }
      setSelectionLoading(false);
      op.current?.hide();
  };
  const clearSelection = () => {
    setSelectedRows({});
    setRows(0);
  };
  const chevronTemplate = () => (
    <i
      className="pi pi-chevron-down text-gray-600 cursor-pointer ml-2"
      onClick={(e) => op.current?.toggle(e)}
    ></i>
  );
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <div className="relative w-full">
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <div className="flex justify-between items-center text-center">
            <span className="text-blue-800 font-medium">
              Currently selected: {Object.keys(selectedRows).length} rows
            </span>
            {Object.keys(selectedRows).length > 0 && (
             <Button
                label="Clear Selection"
                onClick={clearSelection}
                className="p-button-sm p-button-text text-blue hover:text-gray-700"
                style={{ background: 'none', boxShadow: 'none', border: 'none' }}/>
            )}
          </div>
        </div>
        <OverlayPanel ref={op} className="border rounded-lg shadow-lg w-50">
          <div className="flex flex-col gap-2 items-end">
            <InputNumber
            value={rows}
            onValueChange={(e) => setRows(e.value || 0)}
            placeholder="Enter rows..."
            min={0}
            max={totalRecords}
            showButtons={false}
            className="w-full flex-shrink-0"
            inputClassName="w-full text-center text-gray-700 bg-blue-600 border-gray-400 rounded-md p-1"/>
            <Button
              label={selectionLoading ? "Selecting..." : "Submit"}
              onClick={handleSelectRows}
              className="p-button-sm p-button-outlined w-20 text-xs border-gray-400 text-gray-700 hover:bg-gray-100 h-8"
              disabled={selectionLoading || rows <= 0}/>
          </div>
        </OverlayPanel>
        <DataTable
          value={artData}
          paginator
          lazy
          totalRecords={totalRecords}
          rows={artData.length}        
          first={page * artData.length}
          onPage={onPageChange}
          loading={loading}
          selectionMode="checkbox"
          selection={current}
          onSelectionChange={onSelectionChange}
          dataKey="id"
          tableStyle={{ minWidth: "60rem" }}
          className="rounded-md overflow-hidden border border-gray-200 bg-white">
          <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
          <Column
            header={
            <div className="flex items-center">
              <span>Code</span>
              {chevronTemplate()}
            </div>
            }
            field="id"
            />
          <Column field="title" header="Title" />
          <Column field="place_of_origin" header="Place of Origin" />
          <Column field="artist_display" header="Artist" />
          <Column field="inscriptions" header="Inscriptions" />
          <Column field="date_start" header="Date Start" />
          <Column field="date_end" header="Date End" />
        </DataTable>
      </div>
    </div>
  );
};

export default App;