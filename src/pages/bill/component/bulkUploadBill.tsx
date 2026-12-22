import { ChangeEvent, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DocumentDownload, DocumentUpload } from 'iconsax-reactjs';

import MainCard from 'components/MainCard';
import { openSnackbar } from 'api/snackbar';
import { bulkCreateBillViaExcel } from 'service/bill';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // same limit as the API
const TEMPLATE_URL = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/Bill_Bulk_Create_Template.xlsx`;

interface BulkUploadBillProps {
    branchList: any[];
    onSuccess: () => void;
}

const BulkUploadBill = ({ branchList, onSuccess }: BulkUploadBillProps) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [branchID, setBranchID] = useState<number | null>(null);
    const [billDate, setBillDate] = useState<string>('');
    const [errors, setErrors] = useState<string[]>([]);
    const [isUploading, setIsUploading] = useState<boolean>(false);

    const clearFile = () => {
        setFile(null);
        if (inputRef.current) inputRef.current.value = '';
    };

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0] || null;
        setErrors([]);
        if (selected && !/\.xlsx$/i.test(selected.name)) {
            setErrors(['Please select an .xlsx Excel file']);
            clearFile();
            return;
        }
        if (selected && selected.size > MAX_FILE_SIZE) {
            setErrors(['File must be 2 MB or smaller']);
            clearFile();
            return;
        }
        setFile(selected);
    };

    const handleUpload = async () => {
        if (isUploading) return;
        if (!branchID || !billDate || !file) {
            setErrors([!branchID ? 'Please select a branch' : !billDate ? 'Please select a bill date' : 'Please choose an Excel file']);
            return;
        }
        setIsUploading(true);
        setErrors([]);
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('userID', String(branchID));
            formData.append('billdate', billDate);

            const response: any = await bulkCreateBillViaExcel(formData);
            if (!response?.success) {
                setErrors(String(response?.messageCode || response?.message || 'Upload failed').split('; '));
                return;
            }
            openSnackbar({
                open: true,
                message: `${response.data?.length ?? 0} bills created successfully`,
                variant: 'alert',
                alert: { color: 'success' }
            });
            clearFile();
            onSuccess();
        } catch (error: any) {
            // messageCode carries the row-level reason; message can be a generic server error
            setErrors(String(error?.messageCode || error?.message || 'Upload failed').split('; '));
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <MainCard title="Bulk Upload Bills" border={false} shadow="0 2px 14px 0 rgb(32 40 45 / 8%)">
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Create many bills from an Excel (.xlsx) file. The branch and bill date you choose here apply to every row. If any row
                has a problem, no bills are created.
            </Typography>
            <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 4 }}>
                    <Autocomplete
                        fullWidth
                        disabled={isUploading}
                        options={branchList}
                        value={branchList.find((item) => item.id === branchID) || null}
                        onChange={(_, newValue: any) => setBranchID(newValue ? newValue.id : null)}
                        getOptionLabel={(option: any) => option.lastName || ''}
                        renderInput={(params) => <TextField {...params} required label="Branch" />}
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                        fullWidth
                        type="date"
                        required
                        label="Bill Date"
                        disabled={isUploading}
                        value={billDate}
                        onChange={(e) => setBillDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                    <Button component="label" variant="outlined" fullWidth size="large" disabled={isUploading} startIcon={<DocumentUpload />}>
                        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {file ? file.name : 'Choose Excel file'}
                        </Box>
                        <input ref={inputRef} hidden type="file" accept=".xlsx" onChange={handleFileChange} />
                    </Button>
                </Grid>
                <Grid size={{ xs: 12 }}>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, justifyContent: 'space-between' }}>
                        <Button component="a" href={TEMPLATE_URL} download variant="text" startIcon={<DocumentDownload />}>
                            Download template
                        </Button>
                        <Button
                            variant="contained"
                            onClick={handleUpload}
                            disabled={!file || !branchID || !billDate || isUploading}
                            startIcon={isUploading ? <CircularProgress size={14} color="inherit" /> : null}
                        >
                            {isUploading ? 'Uploading...' : 'Upload & Create Bills'}
                        </Button>
                    </Box>
                </Grid>
                {errors.length > 0 && (
                    <Grid size={{ xs: 12 }}>
                        <Alert severity="error" sx={{ maxHeight: 200, overflow: 'auto' }}>
                            {errors.map((error, index) => (
                                <div key={index}>{error}</div>
                            ))}
                        </Alert>
                    </Grid>
                )}
            </Grid>
        </MainCard>
    );
};

export default BulkUploadBill;
